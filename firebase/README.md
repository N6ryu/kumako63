# 後援会テスト受付の反映手順

Firebase プロジェクトは kumako-63rd、作業ディレクトリは Cloud Shell の ~/kumako-firebase-test です。

1. Firebase Extensions の「Trigger Email from Firestore」を設定します。既存インスタンスがある場合は再利用し、監視先が既定データベースの mail であること、送信用SMTPと差出人を確認します。mail はクライアントから読み書きできない設定が必要です。
2. 下記のパッチを Cloud Shell で適用します。既存の会員登録や予約処理はファイル単位で上書きしません。

~~~sh
cd ~/kumako-firebase-test
curl -fsSL https://raw.githubusercontent.com/N6ryu/kumako63/presale-test-dec10/firebase/multi-member.patch -o /tmp/multi-member.patch
curl -fsSL https://raw.githubusercontent.com/N6ryu/kumako63/presale-test-dec10/firebase/presale.patch -o /tmp/presale.patch
git apply --check /tmp/multi-member.patch /tmp/presale.patch && git apply /tmp/multi-member.patch /tmp/presale.patch
node --check functions/engine.cjs
~~~

3. Firestore の config/presale の mode が test であることを確認し、closesAtMs（数値）を 1796893200000 に更新します。日本時間2026年12月10日18時です。status と opensAtMs も受付期間に合っていることを確認します。
4. 予約関数を反映します。

~~~sh
firebase deploy --only functions:presale:claimMemberV1,functions:presale:myMembersV1,functions:presale:myReservationV1,functions:presale:seatAvailabilityV1,functions:presale:holdSeatsV1,functions:presale:confirmReservationV1,functions:presale:releaseHoldV1 --project kumako-63rd
~~~

5. 新規テスト予約で残り時間、控えの受信、mail/{受付番号} の delivery.state が SUCCESS になることを確認してから、GitHub の案内画面を公開してください。締切直前は残り受付時間が仮押さえ時間の上限です。
