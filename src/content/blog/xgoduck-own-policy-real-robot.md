---
title: "自分で学習した歩行モデルで XGO-Duck を歩かせる：学習から実機への差し替え、公式モデルとの比較まで"
date: 2027-01-02
tags: ["ロボット", "XGO-Duck", "強化学習", "フィジカルAI"]
description: "小型の二足ロボット XGO-Duck の歩行モデルを、公式の学習用プログラムを使って自分の PC で学習し、実機に入れて歩かせた記録です。モデルの差し替え方、滑らかすぎて「公式のままでは？」と疑いハッシュで確かめた話、公式モデルと並べた比較を、動画とコマンドつきで書いています。"
draft: false
image: "/static/images/blog/xgoduck-own-policy-real-robot/eyecatch.jpg"
imageAlt: "木の床を歩く二足ロボット XGO-Duck。左が自分で学習したモデル、右が公式モデル"
---

## はじめに

小型の二足ロボット「XGO-Duck」を、自分で学習した歩行モデルで歩かせました。

<figure class="post-video" style="max-width: 360px"><video controls playsinline preload="metadata" poster="/static/images/blog/xgoduck-own-policy-real-robot/own-walk-poster.webp" width="540" height="960"><source src="/static/images/blog/xgoduck-own-policy-real-robot/own-walk.mp4" type="video/mp4"></video><figcaption>自分で学習したモデルで歩く XGO-Duck</figcaption></figure>

今後、自作のロボットを作りたいと思っています。そのためには、ハードウェアとソフトウェアの両方の作り方を理解する必要があります。ただ、いきなりゼロから作ると学習コストが高いので、まずは既製品を使いました。

ここでいう「モデル」は、体の傾きや関節の角度を受け取って、次に関節をどう動かすかを決めるファイルです。XGO-Duck には、メーカーが学習したモデルが最初から入っています。[前回の記事](/blog/xgoduck-assembly-official-policy-walking/)では、キットを組み立てて、その公式のモデルで歩かせました。今回は、歩行のモデルだけを自分で学習したものに入れ替えます。

- 公式の学習用プログラムを使って、自分の PC で歩行を学習しました
- できたモデルを実機に入れて歩かせ、本当に自分のモデルで動いているかを確かめました
- 公式のモデルと並べて、歩き方を比べました

### 参考にしたもの

- [xgoduck_rl（公式の学習用プログラム、GitHub）](https://github.com/LuwuDynamics/xgoduck_rl)
- [Train and export a motion policy（公式 Wiki）](https://wiki.xgorobot.com/kb/the-xgo-series-robot/duck-rl)
- [開発者向けガイド（ドラゴンロボットラボ）](https://robotic.dragon.biz/guide/draduck-developer-guide/)：日本の販売店のガイド。モデルの差し替え方はこれに沿っています

## シミュレーションで学習する

学習といっても、実機を何度も転ばせるわけではありません。PC の中のシミュレーションでロボットを何度も歩かせ、うまく動けたら点（報酬）を与えて、点が増える動き方を覚えさせます。やり方は[連載1本目](/blog/mujoco-playground-bipedal-walking-rl/)と同じ、PPO という強化学習の手法です。

使ったのは公式の xgoduck_rl です。報酬などの設定は公式の初期値のままにしました。PC は1本目と同じ、WSL2 と RTX 4070 SUPER（VRAM 12GB）です。Python 3.12 と uv を使います。

```bash
git clone https://github.com/LuwuDynamics/xgoduck_rl.git
cd xgoduck_rl
uv sync
```

いきなり本番を回さず、先に100回だけの短い学習で、最後まで動くことを確かめました。

```bash
uv run train Mjlab-Velocity-Flat-XgoDuck --env.scene.num-envs 4096 --agent.max-iterations 100
```

`Mjlab-Velocity-Flat-XgoDuck` は、平地で速度の指示どおりに歩く練習です。4096台のロボットを同時に動かします。1回は、全部の台を約0.5秒ずつ動かし、その結果でモデルを少し直すまでです。

本番は、公式の既定どおり5万回です。学習中の様子も見たかったので、動画を撮る指定を付けました。

```bash
MUJOCO_GL=egl PYOPENGL_PLATFORM=egl nohup uv run train Mjlab-Velocity-Flat-XgoDuck \
  --env.scene.num-envs 4096 --agent.max-iterations 50000 \
  --video True --video-interval 240000 --video-length 1000 \
  --env.viewer.max-extra-envs 15 --env.viewer.width 640 --env.viewer.height 480 \
  --env.viewer.distance 2 --env.viewer.elevation -30 --env.scene.env-spacing 0.5 \
  > train_xgoduck.log 2>&1 &
```

学習には2日近くかかりました。1本目の二足の学習は約27分だったので、だいぶ長いです。

<figure class="post-video"><video controls playsinline preload="metadata" poster="/static/images/blog/xgoduck-own-policy-real-robot/train-parallel-poster.webp" width="640" height="480"><source src="/static/images/blog/xgoduck-own-policy-real-robot/train-parallel.mp4" type="video/mp4"></video><figcaption>実機に入れたモデルの、学習中の様子（約2万回目）。同時に動かしている4096台のうち、一部を映しています。ロボットの3Dモデルの出典：<a href="https://github.com/LuwuDynamics/xgoduck_rl">LuwuDynamics/xgoduck_rl</a>（公式リポジトリ）</figcaption></figure>

### つまずいた点：動画付きの学習が失敗した

動画を撮る指定を付けた学習は、最初は失敗しました。先頭に `MUJOCO_GL=egl` と `PYOPENGL_PLATFORM=egl` の2つを足してやり直すと、動きました。画面のない環境で絵を描くための指定です。

動画の指定では、ほかに2つ気をつける所があります。

- `--video` だけでは受け付けられず、`--video True` と値まで書きます
- 撮る間隔が既定のままだと、5万回で約600本もの動画ができる計算です。`--video-interval 240000` にすると、約1万回ごとに1本になります

### 学習の結果

報酬は最初の1,500回ほどで一気に上がり、いったん少し下がってから、あとはほぼ横ばいでした。

<figure><img src="/static/images/blog/xgoduck-own-policy-real-robot/curve-mean-reward.webp" alt="平均の報酬のグラフ。横軸が学習の回数で、最初に約150まで上がり、少し下がったあと、5万回までほぼ横ばい" width="945" height="286" loading="lazy"><figcaption>報酬の平均。横軸は学習の回数。左端の色ちがいの短い線は、先に試した短い学習です</figcaption></figure>

一方で、旋回の指示にどれだけ合わせられたかを見ると、最後まで少しずつ伸びています。

<figure><img src="/static/images/blog/xgoduck-own-policy-real-robot/curve-angular-velocity.webp" alt="旋回の指示に合わせられた度合いのグラフ。最初に大きく上がり、そのあとも5万回までゆるやかに上がっている" width="941" height="286" loading="lazy"><figcaption>旋回の指示に合わせられた度合い。高いほど指示に近い</figcaption></figure>

5万回も必要だったのかは分かりません。前に歩くだけなら、もっと少ない回数で足りたかもしれません。

### 実機の前に、シミュレーションで歩かせる

実機に入れる前に、学習を終えたモデルをシミュレーションで動かしました。次のコマンドを実行し、表示された URL をブラウザで開くと、スライダーで速度を指示できます。

```bash
uv run play Mjlab-Velocity-Flat-XgoDuck --viewer viser
```

<figure class="post-video"><video controls playsinline preload="metadata" poster="/static/images/blog/xgoduck-own-policy-real-robot/sim-walk-realtime-poster.webp" width="960" height="552"><source src="/static/images/blog/xgoduck-own-policy-real-robot/sim-walk-realtime.mp4" type="video/mp4"></video><figcaption>学習を終えたモデルを、シミュレーションで動かしたところ。紫の矢印が速度の指示です。ロボットの3Dモデルの出典：<a href="https://github.com/LuwuDynamics/xgoduck_rl">LuwuDynamics/xgoduck_rl</a>（公式リポジトリ）</figcaption></figure>

速度の指示を変えると、歩幅も変わりました。動画の最初で頭を下げて前かがみになっているのは、前へ 1 m/s という速い指示を出した場面です。公式のコードを見ると、練習している前後の速さは ±0.4 m/s までなので、練習していない速さだったからかもしれません。それでも転びませんでした。

## 自分のモデルを実機に入れる

まず、学習の結果を ONNX という形式のファイルに書き出します。`<…>` の所は、自分の環境のものに置き換えてください（以下のコマンドも同じです）。

```bash
uv run python scripts/export.py Mjlab-Velocity-Flat-XgoDuck \
  --checkpoint-file logs/rsl_rl/xgoduck_velocity/<学習のフォルダ>/model_49999.pt \
  --onnx-file my_walk.onnx
```

XGO-Duck の中では、動作ごとに別のモデルのファイルが使われています。歩行は `xgoduck_walk.onnx` です。[開発者向けガイド](https://robotic.dragon.biz/guide/draduck-developer-guide/)によると、入力と出力の形が同じ ONNX なら、このファイルと差し替えるだけで使えます。

パソコンから、元のモデルを控えたうえで、自分のモデルを同じ名前で送ります。

```bash
ssh arduino@<ダックのIP> 'cp ~/ArduinoApps/xgoduck_ai/python/xgoduck_walk.onnx ~/xgoduck_walk.original.onnx'
scp my_walk.onnx arduino@<ダックのIP>:ArduinoApps/xgoduck_ai/python/xgoduck_walk.onnx
```

次に、ssh でダックに入って、アプリを起動し直します。**止めるとサーボの力が抜けて崩れるので、先に寝かせるか、手で支えておきます。**

```bash
arduino-app-cli app stop user:xgoduck_ai
arduino-app-cli app start user:xgoduck_ai
```

公式のモデルに戻すときは、控えたファイルを元の場所にコピーして、同じようにアプリを起動し直します。

```bash
cp ~/xgoduck_walk.original.onnx ~/ArduinoApps/xgoduck_ai/python/xgoduck_walk.onnx
```

なお、ダックのソフトを更新すると、歩行のモデルも標準のものに置き換わるので、自分のモデルは送り直しになります。

## 歩かせてみる

床に置いて前に歩かせると、転ばずにカメラの前まで来ました。

<figure class="post-video" style="max-width: 360px"><video controls playsinline preload="metadata" poster="/static/images/blog/xgoduck-own-policy-real-robot/own-walk-poster.webp" width="540" height="960"><source src="/static/images/blog/xgoduck-own-policy-real-robot/own-walk.mp4" type="video/mp4"></video><figcaption>自分で学習したモデルで、カメラに向かって歩かせたところ</figcaption></figure>

### 滑らかすぎて「公式のままでは？」と疑った

ところが、歩きが滑らかすぎて、公式のモデルのまま動いているのではと疑いました。差し替えに失敗していても、公式のモデルで歩くので、見た目では気づけません。

そこで、ファイルのハッシュを比べました。ハッシュは、ファイルの中身から計算する「指紋」のような文字列です。中身が同じなら同じ値になり、少しでも違えば別の値になります。ここでは MD5 という種類を使いました。

ダックの中では、いま入っているモデルと、控えておいた公式のモデルの値を出します。

```bash
md5sum ~/ArduinoApps/xgoduck_ai/python/xgoduck_walk.onnx ~/xgoduck_walk.original.onnx
```

パソコンでは、送った元のファイルの値を出します。WSL に書き出したままなら、書き出したフォルダで同じ `md5sum` を使います。

```bash
md5sum my_walk.onnx
```

Windows 側にコピーしたファイルなら、PowerShell で次のコマンドを使います。

```powershell
certutil -hashfile <コピーしたファイルのパス> MD5
```

結果は次のとおりです。

| ファイル | MD5（先頭の8文字） |
|---|---|
| パソコンにある自分のモデル | `559a4573` |
| ダックに入っている歩行のモデル | `559a4573` |
| 控えておいた公式のモデル | `a48d4112` |

上の2つは全部の文字が同じで、公式の控えとは違いました。**歩いていたのは、自分で学習したモデルでした。**

### 学習したのは歩行だけ

入れ替えたのは歩行のモデルだけです。転んだときの起き上がりは `xgoduck_getup.onnx` という別のモデルが受け持っていて、こちらは公式のままです。座る・キックなどの動作も同じです。

## 公式モデルと比べる

同じ場所から、同じ向きに歩かせた動画を並べました。右の公式モデルは、前回の記事で「だんだん右にずれていく」と書いたときの歩行です。

<figure class="post-video"><video controls playsinline preload="metadata" poster="/static/images/blog/xgoduck-own-policy-real-robot/compare-walk-poster.webp" width="960" height="854"><source src="/static/images/blog/xgoduck-own-policy-real-robot/compare-walk.mp4" type="video/mp4"></video><figcaption>左が自分で学習したモデル、右が公式モデル。歩き出しをそろえています</figcaption></figure>

ぱっと見では、公式と差がありません。進む速さはほぼ同じで、歩くときに頭が左右に揺れるのも同じです。学習はうまくいったと思います。

違って見えたのは、右へのずれです。自分のモデルはカメラのすぐ前まで来ましたが、公式のモデルは右へ大きくずれて、画面の外へ出ました。自分のモデルの方がまっすぐ歩いたかもしれません。

1回試しただけですが、うまく歩いてよかったです。

## おわりに

公式の学習用プログラムを初期設定のまま使い、自分の PC で学習したモデルで、実機を歩かせるところまでできました。学習さえ終われば、あとはファイルを1つ差し替えるだけで、実機で試せます。

一度歩かせられたことで、強化学習の報酬設計を変えて、自分専用のモーションを作って動かす手段も、なんとなく分かったのでよかったです。次は、この調子で自分用のモーションの追加に挑戦します。
