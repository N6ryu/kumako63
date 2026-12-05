# 後援会テスト受付の反映手順

Firebase プロジェクトは kumako-63rd、作業ディレクトリは Cloud Shell の ~/kumako-firebase-test です。

1. 学校アカウントの Apps Script に receipt-gas/Receipt.gs と receipt-gas/appsscript.json を設定し、checkReceiptConnection で Firestore の読取を確認します。startTestReceipts を一度実行すると、開始後の新規テスト予約を毎分確認して送信します。mail のクライアント読み書きは許可しません。PROCESSING や NEEDS_REVIEW のままの記録は、再送前に個別に確認してください。
2. 2026年12月4日に確認した Cloud Shell のコードには linkedMembers による複数会員対応があるため、presale.patch のみ適用します。既存の会員登録や予約処理はファイル単位で上書きしません。

~~~sh
cd ~/kumako-firebase-test
curl -fsSL https://raw.githubusercontent.com/N6ryu/kumako63/presale-test-dec10/firebase/presale.patch -o /tmp/presale.patch
git apply --check /tmp/presale.patch && git apply /tmp/presale.patch
node --check functions/engine.cjs
~~~

3. Firestore の config/presale の mode が test であることを確認し、closesAtMs（数値）を 1796893200000 に更新します。日本時間2026年12月10日18時です。status と opensAtMs も受付期間に合っていることを確認します。
4. 予約関数を反映します。

~~~sh
firebase deploy --only functions:presale:claimMemberV1,functions:presale:myMembersV1,functions:presale:myReservationV1,functions:presale:seatAvailabilityV1,functions:presale:holdSeatsV1,functions:presale:confirmReservationV1,functions:presale:releaseHoldV1 --project kumako-63rd
~~~

5. 新規テスト予約で残り時間、控えの受信、mail/{受付番号} の delivery.state が SUCCESS になることを確認してから、GitHub の案内画面を公開してください。締切直前は残り受付時間が仮押さえ時間の上限です。

## 12月12日（土）の本番受付

テスト受付終了後に残ったテスト予約を確認・解除し、座席割り当てと会員名簿を保持した状態で切り替えます。この変更の公開前に、本番の振込案内と確認メールを別途確認してください。

config/presale の対象項目は次のとおりです。一つの更新で設定し、ほかの設定値を維持します。

| 項目 | 本番値 |
|---|---|
| mode | live |
| status | open |
| opensAtMs | 1797037200000（12月12日10:00 JST） |
| closesAtMs | 1797066000000（12月12日18:00 JST） |

予約関数には presale.patch の本番用期限判定が必要です。先にテスト環境で配備済みの関数を照合してください。18:00以降の新規仮押さえは closesAtMs で自動停止します。18:00に status を停止へ変更すると既存の仮押さえも確定できなくなるため、最後の仮押さえの期限までは open を保ちます。17:59:30に成立した仮押さえは18:01:30に失効します。
