const receiptDb = 'https://firestore.googleapis.com/v1/projects/kumako-63rd/databases/(default)/documents';

function receiptRequest_(path, options = {}) {
  const response = UrlFetchApp.fetch(receiptDb + path, {
    ...options, headers: {Authorization: 'Bearer ' + ScriptApp.getOAuthToken()},
    muteHttpExceptions: true
  });
  const status = response.getResponseCode();
  const data = JSON.parse(response.getContentText() || '{}');
  if (status < 200 || status >= 300) {
    const error = new Error('Firestore ' + status + ' ' + (data.error?.message || '接続エラー'));
    error.httpStatus = status;
    throw error;
  }
  return data;
}

function checkReceiptConnection() {
  const config = receiptRequest_('/config/presale').fields;
  receiptRequest_('/mail?pageSize=1&mask.fieldPaths=delivery');
  if (config.mode?.stringValue !== 'test') throw new Error('テストモードを確認してください。');
  console.log('接続OK：予約設定とメール送信待ち一覧を読み取れました。');
}

function startTestReceipts() {
  checkReceiptConnection();
  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('receiptStart')) props.setProperty('receiptStart', new Date().toISOString());
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'deliverTestReceipts')) {
    ScriptApp.newTrigger('deliverTestReceipts').timeBased().everyMinutes(1).create();
  }
  console.log('自動送信を開始しました。開始後の新規テスト予約が対象です。');
}

function receiptState_(doc, state) {
  const id = doc.name.split('/').pop();
  const query = '?updateMask.fieldPaths=delivery&currentDocument.updateTime=' + encodeURIComponent(doc.updateTime);
  return receiptRequest_('/mail/' + encodeURIComponent(id) + query, {
    method: 'patch', contentType: 'application/json',
    payload: JSON.stringify({fields:{delivery:{mapValue:{fields:{
      state:{stringValue:state}, at:{timestampValue:new Date().toISOString()}
    }}}}})
  });
}

function deliverTestReceipts() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    const props = PropertiesService.getScriptProperties();
    const start = Date.parse(props.getProperty('receiptStart'));
    if (!Number.isFinite(start)) throw new Error('startTestReceipts を先に実行してください。');
    const token = props.getProperty('receiptPage');
    const page = receiptRequest_('/mail?pageSize=50' + (token ? '&pageToken=' + encodeURIComponent(token) : ''));
    for (const doc of page.documents || []) {
      if (Date.parse(doc.createTime) < start || doc.fields?.delivery) continue;
      const id = doc.name.split('/').pop();
      if (!/^K63-[0-9a-f-]{20,64}$/i.test(id)) continue;
      const order = receiptRequest_('/orders/' + encodeURIComponent(id)).fields;
      const to = order.email?.stringValue;
      const seats = order.seatIds?.arrayValue?.values?.map(v => v.stringValue);
      if (order.mode?.stringValue !== 'test' || !to || !/^[^\s@,;<>]+@[^\s@,;<>]+$/.test(to) ||
          doc.fields.to?.stringValue !== to || !seats?.length) continue;
      if (!MailApp.getRemainingDailyQuota()) return;
      let claimed;
      try { claimed = receiptState_(doc,'PROCESSING'); }
      catch (e) { if ([409,412].includes(e.httpStatus)) continue; throw e; }
      // An ambiguous send must be reviewed before it can be retried.
      try {
        MailApp.sendEmail({
          to, name:'熊本工業高校吹奏楽部 後援会',
          subject:'【テスト申込み受付】第63回 熊工定期演奏会',
          body:['後援会先行販売のテスト申込みを受け付けました。',
            '受付番号：' + id, '座席：' + seats.join('、'),
            'このメールは操作テストの控えです。正式なチケット予約ではありません。',
            '銀行振込は行わないでください。'].join('\n')
        });
      } catch (e) {
        receiptState_(claimed,'NEEDS_REVIEW');
        throw e;
      }
      receiptState_(claimed,'SUCCESS');
    }
    if (page.nextPageToken) props.setProperty('receiptPage',page.nextPageToken);
    else props.deleteProperty('receiptPage');
  } finally { lock.releaseLock(); }
}
