---
title: "二足ロボット XGO-Duck を組み立てて歩かせる：キットの組み立てから、公式の学習済みモデルで実機歩行まで"
date: 2026-12-22
tags: ["ロボット", "XGO-Duck", "フィジカルAI", "電子工作"]
description: "小型の二足ロボット XGO-Duck のキットを組み立て、公式の学習済みモデル（強化学習で作られた歩行モデル）で実機を歩かせた記録です。ソフトのセットアップ、サーボの ID 設定、組み立て、校正の流れと、首のサーボを逆向きに付けた失敗など、つまずいた点を写真と動画つきで書いています。"
draft: true
image: "/static/images/blog/xgoduck-assembly-official-policy-walking/eyecatch.jpg"
imageAlt: "木の床の上を歩く、組み立てたばかりの二足ロボット XGO-Duck"
---

## はじめに

[前回の記事](/blog/mujoco-playground-bipedal-walking-rl/)では、シミュレーションの中で「強化学習で二足ロボットを歩かせる」流れを一通り試しました。今回はいよいよ実機です。小型の二足ロボット「XGO-Duck」のキットを組み立て、メーカーが公開している学習済みの歩行モデルをそのまま使って、床の上を歩かせるところまで進めました。

- キットが届いてから、ソフトのセットアップ、サーボの ID 設定、組み立て、校正まで
- 公式の学習済みモデルで歩かせた結果（歩く・前回り・起き上がれない）
- 途中でつまずいた点（首のサーボを逆向きに付けた、電池ホルダーのねじが効かない、など）

自分で学習したモデルを実機に載せるのは、次の記事で書きます。

<figure class="post-video"><video controls playsinline preload="metadata" poster="/static/images/blog/xgoduck-assembly-official-policy-walking/official-walk-poster.webp" width="960" height="540"><source src="/static/images/blog/xgoduck-assembly-official-policy-walking/official-walk.mp4" type="video/mp4"></video><figcaption>公式の学習済みモデルで歩く XGO-Duck（76秒）。iPhone アプリで前後・旋回を操作しています</figcaption></figure>

### 参考にしたもの

- [XGO-Duck ソフトウェアのセットアップ（ドラゴンロボットラボ）](https://robotic.dragon.biz/guide/xgo-duck-software-setup/)：日本の販売店の手順。この記事のセットアップはこれに沿っています
- [XGO-Duck 組み立てガイド（ドラゴンロボットラボ）](https://robotic.dragon.biz/guide/xgo-duck-assembly/)
- [サーボの ID 設定とキャリブレーション（ドラゴンロボットラボ）](https://robotic.dragon.biz/blog/feetech-servo-id-setup/)
- [XGO-Duck 公式 Wiki 05 · Calibrate and take the first steps（Luwu Dynamics）](https://wiki.xgorobot.com/kb/the-xgo-series-robot/duck-guide-07?model=duck)
- [xgoduck_runtime_arduino（公式の実機用プログラム、GitHub）](https://github.com/LuwuDynamics/xgoduck_runtime_arduino)
- [xgoduck_rl（公式の学習用プログラム、GitHub）](https://github.com/LuwuDynamics/xgoduck_rl)

## XGO-Duck とキット

XGO-Duck は、Luwu Dynamics が作った小型の二足ロボットです。Pollen Robotics の「Microduck」をもとにしていて、サーボ（角度を指定して動かせるモーター）15個で動きます（[公式の技術資料](https://github.com/LuwuDynamics/xgoduck_runtime_arduino/blob/master/docs/technical_reference.md)）。

選んだ理由は2つあります。1つは、もとにした Microduck（Pollen Robotics）は、新しく予約すると届くのが2027年4月以降になり、待てなかったことです。もう1つは、XGO-Duck には公式の学習用プログラム（[xgoduck_rl](https://github.com/LuwuDynamics/xgoduck_rl)）と手順が公開されていて、前回のようにシミュレーションで学習したモデルを、実機に載せるところまで試せることです。

日本の販売店ドラゴンロボットラボで、電子部品キット（音声・カメラ・ToF つき、91,600円）と3Dプリント部品一式（6,000円）を買い、自分で組み立てました。キットの中身は、商品ページによると次のとおりです（[キットの商品ページ](https://robotic.dragon.biz/products/xgo-duck-kit/)）。

- サーボ Feetech HD-1910 ×15（脚10個、首と頭4個、くちばし1個）
- Arduino UNO Q（ロボットの頭脳になるボード）と拡張ボード（姿勢を測る IMU つき）
- 3ピンケーブル（8cm ×12、15cm ×3）
- 18650 バッテリーパック（2,500mAh 以上、目安で約1時間動く）と 8.4V の充電器
- 音声・カメラ・ToF（距離センサー）の拡張パック

3Dプリント部品は別売りです。製品保証はなく、初期不良の申し出は到着から7日以内なので、組み立てる前に部品の数と動作を確かめました。

<div class="photo-row cols-3 thumbs">
  <figure><img src="/static/images/blog/xgoduck-assembly-official-policy-walking/01-kit-box.webp" alt="開封したキットの箱。スポンジにサーボの箱15個、バッテリー、基板、充電器が収まっている" width="1600" height="1200"><figcaption>開封したキット</figcaption></figure>
  <figure><img src="/static/images/blog/xgoduck-assembly-official-policy-walking/02-printed-parts.webp" alt="白と紫の3Dプリント部品と、部品チェックリストの紙" width="1600" height="1200"><figcaption>3Dプリント部品（別売り）</figcaption></figure>
  <figure><img src="/static/images/blog/xgoduck-assembly-official-policy-walking/03-boards.webp" alt="拡張ボードと Arduino UNO Q の箱" width="1600" height="1200"><figcaption>拡張ボードと Arduino UNO Q</figcaption></figure>
</div>

### 中で何が動いているか

公式の技術資料によると、Arduino UNO Q は1枚の中に「2つのコンピューター」を持っています。Linux が動く側で歩行のモデルを1秒に50回計算し、もう一方のマイコン（STM32U585）側が1秒に100回、15個のサーボと IMU をやりとりします（[technical_reference.md](https://github.com/LuwuDynamics/xgoduck_runtime_arduino/blob/master/docs/technical_reference.md)）。

歩行のモデルは ONNX という形式のファイルで入っています。調べると、ONNX は学習したモデルを、学習に使ったソフトとは別の環境でも動かせるようにする共通のファイル形式らしいです。パソコンで学習したモデルを、ロボットの小さなボードの上で動かすために使われているようです。

公式のプログラムには、歩く・起き上がる・拾う（Pick）・Roulade・座る/立つ・キック（左右）・ローラー用の、8つのモデルが入っています。起動のときに8つとも読み込んでおき、動作に合わせて切り替えます。たとえば、体が大きく傾いた状態（前後に55°より大きい、または左右に35°より大きい）が0.15秒続くと「起き上がり」のモデルに切り替わり、傾きが15°未満の状態が1秒続くと「歩く」モデルに戻ります（同じ資料）。

これらのモデルは、公式が強化学習（PPO）で学習したものです（[xgoduck_rl](https://github.com/LuwuDynamics/xgoduck_rl)）。PPO は前回の記事でも使った手法で、調べると、ロボットが試しに動いてみて、ほめられた（報酬が多かった）動きを少しずつ増やしていく学習のやり方らしいです。今回は自分では学習せず、公式の学習済みモデルとプログラムをそのまま使いました。

## ソフトのセットアップ（組み立ての前に）

販売店の手順では、組み立ての前に、ボード（UNO Q と拡張ボード）だけでソフトを入れます。流れは次のとおりです（[ソフトウェアのセットアップ](https://robotic.dragon.biz/guide/xgo-duck-software-setup/)）。

1. パソコンに Arduino App Lab（Arduino 公式の無料アプリ）を入れ、UNO Q だけを USB-C でつないで、キーボード配列・ボードの名前・Wi-Fi・ボードのパスワードを設定する
2. USB-C を外して UNO Q を拡張ボードに重ね、もう一度つないで、ボードの IP アドレスを控える
3. パソコンから ssh でボードに入り、販売店のセットアップのコマンドを4行実行する

```bash
ssh -o StrictHostKeyChecking=accept-new -o LogLevel=ERROR arduino@<ボードのIP>
```

ボードに入ったら、ガイドの4行（ダウンロード、ファイルが壊れていないかの確認、展開、インストール）を順に実行します。ファイル名とハッシュの値は版によって変わるので、実行するときはガイドに書いてある最新の値を使ってください。インストールは「1/6」から「6/6」まで進み、日本語版の制御アプリ、iPhone アプリとの連携、音声の準備がまとめて入ります。

### つまずいた点：App Lab の初期設定で Next が進まない

App Lab の最初の設定画面（Board configuration）で、Next を押しても次に進みませんでした。USB-C ケーブルを抜き差しして App Lab を開き直したら進みました。Arduino のフォーラムにも、同じような不具合の報告があります（[Arduino Forum](https://forum.arduino.cc/t/app-lab-0-7-0-on-windows-10-two-bugs-in-first-time-setup-wizard-xrdp-tip-for-multi-pc-access/1443930)）。

### つまずいた点：マイコンへの書き込みが時間切れになった

インストールの最後（6/6）で、マイコンへの書き込みが失敗しました。

```text
[INFO] Error: timeout waiting for algorithm, a target reset is recommended
[INFO] Error: error executing stm32l4 flash write algorithm
[INFO] Error: block write failed
...
[ERROR] Failed uploading: uploading error: exit status 1
中止: 起動できませんでした。もう一度: arduino-app-cli app start user:xgoduck_ai
```

画面には別のコマンドが案内されましたが、それをそのまま実行する前にガイドを読み直しました。ガイドには「途中で止まったときは、表示を確かめてから同じコマンドをもう一度実行してください。何度実行しても同じ状態になります」とあり、はじめての起動では書き込みに30分〜1時間かかることがある、とも書いてあります。そこで同じインストールのコマンドをもう一度実行したところ、今度は書き込みが通り、最後に「セットアップが終わりました」と出ました。

```text
✓ App "XGO Duck AI" started successfully
起動しました。

セットアップが終わりました。
```

## サーボの ID 設定（組み立ての前に）

新品のサーボはどれも同じ ID なので、1個ずつ拡張ボードにつないで、ID と設定を書き込みます。ブラウザで `http://<ボードのIP>:9527/` を開き、「サーボ設定」の画面で行います（[サーボの ID 設定とキャリブレーション](https://robotic.dragon.biz/blog/feetech-servo-id-setup/)）。

- ID：脚は 10〜14 と 20〜24、首と頭は 30〜33、くちばしは 34（[technical_reference.md](https://github.com/LuwuDynamics/xgoduck_runtime_arduino/blob/master/docs/technical_reference.md)）
- KP と KD は、公式の手順の値（KP 5、KD 10）をそのまま書き込みました。調べると、KP はサーボが目標の角度へ向かう強さ、KD は行き過ぎや揺れを抑える強さを決める値らしいです
- 電圧と過電流の保護を有効にし、電流のしきい値は手順どおり 2A にしました

15個とも書き込んだら、それぞれに ID のラベルを貼りました。

<figure class="portrait"><img src="/static/images/blog/xgoduck-assembly-official-policy-walking/04-servos-id.webp" alt="ID のラベルを貼ったサーボ HD1910M 15個" width="1200" height="1600"><figcaption>ID のラベルを貼ったサーボ15個</figcaption></figure>

### つまずいた点：サーボが回らないと勘違いした

組み立て前に、サーボ単体で「サーボ1個ずつの取り付け確認」を試したところ、最初は回らないと思いました。実際は回転がとてもゆっくりだっただけでした。販売店の記事によると、「テスト開始」を押しただけでは動かず、スライダーを動かすと最大30度動き、10秒さわらないと自動で力が抜けます（[サーボの ID 設定とキャリブレーション](https://robotic.dragon.biz/blog/feetech-servo-id-setup/)）。

## 組み立て

販売店の写真つきの組み立てガイド（[XGO-Duck 組み立てガイド](https://robotic.dragon.biz/guide/xgo-duck-assembly/)）と、公式 Wiki を見比べながら組み立てました。販売店のガイドと公式では、ステップの番号や写真が違うところがあり、見比べるのに少し手間がかかりました。

### つまずいた点：ケーブルの長さの区別がつかない

組み立てガイドは、サーボどうしをつなぐ短いケーブルと、拡張ボードへつなぐ15cmのケーブル3本を書き分けています。商品ページの仕様でも 8cm ×12、15cm ×3 です。ところが、届いたケーブルを実際に測ると、全部15cm でした。

### つまずいた点：頭の配線

頭の中のサーボの配線で迷いました。公式 Wiki によると、頭の中で ID 32 と 33、33 と 34 をケーブルでつなぎ、頭の下から外へ出すのは3本目の1本だけです。頭や口が動けるよう、ケーブルには余裕を残します（[公式 Wiki 04 · Step 28](https://wiki.xgorobot.com/kb/the-xgo-series-robot/duck-guide-06?model=duck)）。

拡張パックの LED の線も短く、カメラモジュールの基板までぎりぎりでした。頭に収めるときに線を引っ張らないよう気をつけました。

<figure><img src="/static/images/blog/xgoduck-assembly-official-policy-walking/05-led-wire.webp" alt="カメラモジュールの基板に LED の線を挿したところ。線にたるみがない" width="1600" height="1200"><figcaption>LED の線をカメラモジュールに挿したところ。たるみがほとんどない</figcaption></figure>

### つまずいた点：電池ホルダーのねじが効かない

電池ホルダー（紫の3Dプリント部品）に基板を留めるねじ穴は2つありますが、そのうち1つが3Dプリントの印刷不良で欠けていました。公開されている公式の3Dモデルと見比べると、本来はこの位置にもねじ穴があります。3Dプリント部品の印刷品質は、あまり良くありませんでした。いまは結束バンドで基板のケースを胴体に巻き付けて留めています（暫定の対処）。

<div class="photo-row cols-2">
  <figure><img src="/static/images/blog/xgoduck-assembly-official-policy-walking/06-battery-holder.webp" alt="紫の電池ホルダーの左上。赤丸のねじ穴のまわりが印刷不良で欠け、糸のような樹脂が残っている" width="1200" height="900"><figcaption>届いた電池ホルダー。左上のねじ穴（赤丸）が印刷不良で欠けている</figcaption></figure>
  <figure><img src="/static/images/blog/xgoduck-assembly-official-policy-walking/06b-battery-holder-official-model.webp" alt="公式の3Dモデルの電池ホルダーを、写真と同じ向きで描いた図。左上のねじ穴に赤丸" width="1200" height="900"><figcaption>公式の3Dモデル（本来の形）。左上にもねじ穴がある<br>出典：Luwu Dynamics <a href="https://github.com/LuwuDynamics/xgoduck_hardware">xgoduck_hardware</a> の V5_AUDIO_VIDEO_BATTERY.stl を描画し、赤丸を追記（<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.ja">CC BY-NC-SA 4.0</a>）</figcaption></figure>
</div>

<figure class="portrait" style="max-width: 320px"><img src="/static/images/blog/xgoduck-assembly-official-policy-walking/07-zip-tie.webp" alt="白い基板ケースを結束バンドで胴体に巻き付けて留めたところ" width="1200" height="1600"><figcaption>結束バンドで留めた暫定の対処</figcaption></figure>

## 校正（キャリブレーション）

組み立てたら、バッテリーを充電してから校正します。充電は電源スイッチを切ってから行い、充電器をつないだまま電源を入れたり動かしたりしないように、販売店のガイドに書かれています（バッテリーやボードが壊れて、電源が入らなくなることがあるそうです）。

校正は、ブラウザの「キャリブレーション」の画面で次の順に行います（[ソフトウェアのセットアップ 手順7](https://robotic.dragon.biz/guide/xgo-duck-software-setup/)、[公式 Wiki 05](https://wiki.xgorobot.com/kb/the-xgo-series-robot/duck-guide-07?model=duck)）。

1. 15個のサーボの中心（画面の写真1〜4の姿勢に合わせる）
2. 首（ID 30）
3. IMU（基板を立てて机に付ける）
4. デフォルト姿勢（立ち姿）が画面の写真と同じか確かめる

公式 Wiki には、校正のあいだはダックを手で支えて、自分の重さを脚で支えさせないように、と書かれています。

### つまずいた点：首のサーボを逆向きに付けていた

手順どおりに校正しても首の角度が合わず、立たせると首がずれて倒れました。首を倒しきった位置でサーボの角度の読み取り値（0〜4095 の範囲）を見ると 2051 で、ほぼ真ん中でした。倒しきった位置なのに真ん中の値になるのはおかしいので、首の ID 30 のサーボを逆向きに付けていたことが分かりました。正しくは、前から見てコネクタが左に来る向きです。

調べていくと、原因は1つではありませんでした。

- 首 ID 30 のサーボの向きが逆
- 首まわりのケーブルが突っ張って、首を引っ張っていた（力を抜いても首が動き続けた）
- ID 31 のまわりのコネクタが浮いて、接触が悪かった

サーボを正しい向きに付け直し、ケーブルに余裕を持たせ（公式 Wiki の組み立ての章にも「関節が動けるように、ケーブルに余裕を残す」とあります）、コネクタを挿し直してから、首の校正をやり直しました。付けるときに、コネクタの向きを写真と見比べていなかったのが原因です。頭を閉じる前に、コネクタの向きを写真と見比べておけばよかったと思います。

<div class="photo-row cols-2">
  <figure><img src="/static/images/blog/xgoduck-assembly-official-policy-walking/08-neck-wrong.webp" alt="頭を持ち上げて首の2つのサーボを見たところ。上のサーボのコネクタが写真の右側にある" width="1200" height="1600"><figcaption>付け直す前。上のサーボ（ID 30）のコネクタが右側にある</figcaption></figure>
  <figure><img src="/static/images/blog/xgoduck-assembly-official-policy-walking/09-neck-fixed.webp" alt="付け直した首のサーボを前から見たところ。上のサーボのコネクタが左側にある" width="1200" height="1600"><figcaption>付け直した後。コネクタが左側にあり、正しい向き</figcaption></figure>
</div>

### つまずいた点：座った姿勢から「デフォルト姿勢」を押すと倒れる

校正のときの座った姿勢のまま、アプリで「デフォルト姿勢」を押すと、急に立ち上がって倒れました。本体を手で支えながらデフォルト姿勢にし、そのあと床に置くと倒れませんでした。

<div class="photo-row cols-2">
  <figure><img src="/static/images/blog/xgoduck-assembly-official-policy-walking/10-front-after-fix.webp" alt="首を付け直して校正し直した後の XGO-Duck の全身を前から見たところ" width="1200" height="1600"><figcaption>校正をやり直した後の全身</figcaption></figure>
  <figure><img src="/static/images/blog/xgoduck-assembly-official-policy-walking/11-side-after-fix.webp" alt="横から見た立ち姿。背中の配線と結束バンドが見える" width="1200" height="1600"><figcaption>横から見た立ち姿</figcaption></figure>
</div>

## 公式の学習済みモデルで歩かせる

校正が終わったら、USB-C を外して平らな床に置き、歩かせます。操作には販売店の iPhone アプリ「Dragon Robot」を使いました。緑の「歩行」を押すと立ち上がり、左のスティックで前後・横、右のスティックで旋回とうなずき、右上の赤いボタンで力が抜けます（[Dragon Robot サポート](https://robotic.dragon.biz/apps/draduck-remote/support/)）。ブラウザの画面からも、キーボードの W/S（前後）、A/D（横）、Q/E（向き）で動かせます。

<figure class="post-video"><video controls playsinline preload="metadata" poster="/static/images/blog/xgoduck-assembly-official-policy-walking/official-walk-poster.webp" width="960" height="540"><source src="/static/images/blog/xgoduck-assembly-official-policy-walking/official-walk.mp4" type="video/mp4"></video><figcaption>公式の学習済みモデルで歩く XGO-Duck（76秒）。43秒ごろに「前回り」の動作をしています</figcaption></figure>

前後に歩き、向きを変えながら床を歩き回りました。43秒ごろにひっくり返ったように見えるのは、転んだのではなく、XGO-Duck に入っている「前回り」の動作を実行しただけです。51秒ごろには手で頭を押していますが、倒れずに踏ん張っています。最後はしゃがんで止まりました。

<figure class="post-video" style="max-width: 360px"><video controls playsinline preload="metadata" poster="/static/images/blog/xgoduck-assembly-official-policy-walking/official-walk-straight-poster.webp" width="540" height="960"><source src="/static/images/blog/xgoduck-assembly-official-policy-walking/official-walk-straight.mp4" type="video/mp4"></video><figcaption>カメラに向かってまっすぐ歩かせたところ（12秒）。だんだん右にずれていく</figcaption></figure>

まっすぐ前に歩かせると、だんだん右にずれていきました。モデルのせいなのか、操作のせいなのかは分かっていません。

### 起き上がれないこともある

寝た姿勢から何度も起き上がろうとして、立てないこともありました。このときは最後に手で起こしました。

<figure class="post-video"><video controls playsinline preload="metadata" poster="/static/images/blog/xgoduck-assembly-official-policy-walking/getup-fail-poster.webp" width="960" height="540"><source src="/static/images/blog/xgoduck-assembly-official-policy-walking/getup-fail.mp4" type="video/mp4"></video><figcaption>寝た姿勢から起き上がろうとするが、立てない（16秒）</figcaption></figure>

### バッテリー

約10分歩かせたあとも、バッテリーの電圧は 8V 台でした。手元のバッテリーのラベルは「3500mAh 7.2V」で、商品ページの「2,500mAh 以上」より大きい容量が入っていました。

## AI に聞いた手順が間違っていたので要注意

セットアップの途中、自分の AI エージェントに充電の手順をまとめてもらったところ、「組み立てる前に、拡張ボードにバッテリーだけをつないで、拡張ボードの差し込み口から充電する」という順番を提案されました。資料と見比べると、この順番は、そのとき確かめた販売店・公式の手順とは合っていませんでした（要確認）。リチウムイオン電池は、充電の制御がおかしいと発熱や発火のおそれがあります。そこで、電池や電源まわりは、販売店・公式のガイドに書いてある手順だけに従うことにしました。販売店のガイドで守るように書かれているのは、充電は電源スイッチを切ってから行うことと、充電器をつないだまま電源を入れたり動かしたりしないことです。

ほかの手順でも、AI がまとめた内容と販売店・公式のガイドが食い違うことがありました。マイコンの書き込みが時間切れになったときのように、画面やまとめに出たものをすぐ実行せず、先に元のガイドを読むようにしています。

## かかった時間

キットが届いた日に、セットアップに約2時間50分、組み立てから校正までに約4時間30分かかりました。合計で約7時間20分です。翌朝に首のサーボを付け直して校正をやり直し、歩かせることができました。

## おわりに

キットの組み立てから、公式の学習済みモデルで実機を歩かせるところまで進めました。公式のモデルは、押されても踏ん張る一方で、起き上がれないときや、まっすぐ歩かせても右にずれていくこともありました。

組み立てでいちばん時間がかかったのは、首のサーボの向きの間違いでした。「手順どおりなのに合わない」ときに、サーボの角度の読み取り値を見て原因を見つけられたのは、よい経験になりました。

次は、前回の記事のようにシミュレーションで自分で学習したモデルを、この XGO-Duck に載せて歩かせます。
