---
title: "初めてのフィジカルAI：SO-101ロボットアームを組み立てて模倣学習でつかませるまで"
date: 2026-12-06
tags: ["ロボット", "LeRobot", "模倣学習", "フィジカルAI"]
description: "秋月電子のSO-101 Pro版ロボットアームキットを、Windows＋LeRobotで組み立て・キャリブレーション・テレオペ・データ収集・ACT学習・実機推論まで通しで動かした記録です。コマンドと、つまずいた点を各手順の中に書いています。"
draft: false
image: "/static/images/blog/so101-lerobot-setup-to-imitation-learning/eyecatch.jpg"
imageAlt: "学習したモデルでテープリールをつかんで置くSO-101"
---

## はじめに

模倣学習を自分の手で一通り回してみたくて、ロボットアーム「SO-101」を組みました。最終的にやりたいのは二足歩行・人型ロボットの強化学習で、SO-101はその第一段階です。

この記事では、開封から「学習したモデルが実機で物をつかんで置く」までを1本で書きます。

- 購入先：秋月電子「SO-101 オープンソースロボットアームキット Pro版 ACアダプター付」（箱の表記は SO-ARM101 Low-Cost AI Arm Servo Motor Kit Pro）
- 中身：リーダー（黒・人が動かす側）とフォロワー（白・ロボット側）の2本分

<div class="photo-row cols-3 thumbs">
  <figure><img src="/static/images/blog/so101-lerobot-setup-to-imitation-learning/01-kit-box.webp" alt="開封前の箱" width="1600" height="1200"><figcaption>開封前の箱</figcaption></figure>
  <figure><img src="/static/images/blog/so101-lerobot-setup-to-imitation-learning/02-kit-contents.webp" alt="部品一式（モーター12個・ケーブル・クランプ・説明書）" width="1600" height="1200"><figcaption>部品一式（モーター12個・ケーブル・クランプ・説明書）</figcaption></figure>
  <figure><img src="/static/images/blog/so101-lerobot-setup-to-imitation-learning/03-printed-parts.webp" alt="3Dプリントパーツ（白がフォロワー、黒がリーダー）" width="1600" height="1200"><figcaption>3Dプリントパーツ（白がフォロワー、黒がリーダー）</figcaption></figure>
</div>

### 費用

| 品目 | 価格（税込） |
|---|---|
| キット Pro版（ACアダプター付き） | ¥50,200 |
| 3Dプリントパーツ（手首カメラマウント含む） | ¥7,280 |
| 手首カメラ InnoMaker 1080P USB2.0 UVC | ¥4,769 |
| USB延長ケーブル 2m | ―（汎用品） |
| 固定カメラ Buffalo BSW500MBK | 手持ち |
| つかむ物（テープリール）・緑のボード | 手持ち |

撮影用に三脚（¥2,499）も買いましたが、ロボットには不要です。

### 参考にしたもの

- [Zenn「Hugging Face LeRobot SO-101をWindowsで動かす実践ガイド」](https://zenn.dev/komination/articles/464cb07be1b77f)：秋月Proキット×Windowsの記録で、いちばん参考になりました
- [Hugging Face 公式 SO-101 ドキュメント（日本語）](https://huggingface.co/docs/lerobot/ja/so101)
- [公式「Imitation Learning on Real-World Robots」](https://huggingface.co/docs/lerobot/il_robots)

## 環境

- PC：Ryzen 7 5700X／RTX 4070 SUPER（VRAM 12GB）／Windows 11
- WSL2は使わず、PowerShellで直接動かしました
- Python 3.12.14、LeRobot 0.7.0、torch 2.15.0、uv 0.12.7、ffmpeg 8.1

Pythonは uv で3.12の仮想環境を作りました。現行のLeRobotは Python 3.12 以上が必要で、古い手順にある3.10では入りません。所要時間は約15分です。

```powershell
powershell -ExecutionPolicy ByPass -c "irm https://astral.sh/uv/install.ps1 | iex"
# ここでPowerShellを開き直す
uv --version
# 作業フォルダ（例：デスクトップのSO-101。自分の環境に合わせて変える）
New-Item -ItemType Directory -Force "$env:USERPROFILE\Desktop\SO-101"
cd "$env:USERPROFILE\Desktop\SO-101"
uv python install 3.12
uv venv --python 3.12
.venv\Scripts\activate
# 「スクリプトの実行が無効」と出たときだけ次を実行してから activate し直す
# Set-ExecutionPolicy -Scope CurrentUser RemoteSigned
uv pip install "lerobot[feetech,core_scripts,training]==0.7.0"
winget install --id=Gyan.FFmpeg -e   # ffmpeg が入っていなければ
```

ポイントは2つです。

- `lerobot[feetech]` だけだと、テレオペ表示・収録・学習に要る `rerun-sdk`・`datasets` などが入らず、`ImportError: 'rerun-sdk' is required` などで止まります。最初から `core_scripts` と `training` を付けて入れます。
- uv で作った仮想環境には pip がありません。追加で入れるときは `pip install` ではなく `uv pip install` を使います。

GPUで学習するなら、torch もここでCUDA版に入れ替えておきます。PyPIから入るWindows版の torch はCPU版で、そのままだと `torch.cuda.is_available()` が False になり、GPUを使えません。

```powershell
uv pip install "torch==2.15.0+cu132" "torchvision==0.29.2+cu132" --index-url https://download.pytorch.org/whl/cu132
python -c "import torch; print(torch.__version__, torch.cuda.is_available(), torch.version.cuda)"
# → 2.15.0+cu132 True 13.2 と出ればOK
```

## モーターID設定

### COMポートの確認

リーダーとフォロワーのドライバボードは同じもので、見た目では区別できません。ボードとUSBケーブルに「L」「F」のラベルを貼り、挿すUSB口も固定しました。COM番号はボードと挿し口の組み合わせで決まるためです。

<figure><img src="/static/images/blog/so101-lerobot-setup-to-imitation-learning/04-driver-boards-labeled.webp" alt="ラベルを貼ったドライバボード2枚" width="1600" height="1200"><figcaption>ラベルを貼ったドライバボード2枚</figcaption></figure>

```powershell
lerobot-find-port
# 「Remove the USB cable ...」と出たら、調べたいボードのUSBを抜いて Enter
```

```
The port of this MotorsBus is 'COM3'
```

私の環境では **フォロワー＝COM3、リーダー＝COM4** でした。以降のコマンドもこの値で書いています（自分の環境に合わせて変えてください）。COMポートの検出はモーター用電源なし、USBだけでできます。

注意点：

- PCとUSBでつなぐときは、ボードのジャンパーを「B」の位置にします。
- 電源はフォロワーが12V、リーダーが5Vです。逆にすると12Vでリーダーのモーターを焼くおそれがあります。
- 電源コードの先端がハンダで広がっていて、端子台に入れるのがきつかったのですが、なんとか入りました。

### IDを書き込む

モーター12個は外見が同じです。特にリーダーはギア比の違うモーターが混ざっているので、箱と本体のラベルで見分けます。

<figure class="portrait"><img src="/static/images/blog/so101-lerobot-setup-to-imitation-learning/05-motor-box-labels.webp" alt="モーター箱のラベル4種" width="1200" height="1600"><figcaption>モーター箱のラベル4種</figcaption></figure>

| 本体の電圧 | ギア比 | 型番 | 使う場所（ID） | 個数 |
|---|---|---|---|---|
| 12V | 1/345 | ST-3215-C047 | フォロワーの全関節（ID1〜6） | 6 |
| 6.0/7.4V | 1/345 | ST-3215-C001 | リーダー shoulder_lift（ID2） | 1 |
| 6.0/7.4V | 1/191 | ST-3215-C044 | リーダー shoulder_pan（ID1）、elbow_flex（ID3） | 2 |
| 6.0/7.4V | 1/147 | ST-3215-C046 | リーダー wrist_flex（ID4）、wrist_roll（ID5）、gripper（ID6） | 3 |

IDは根元から shoulder_pan=1、shoulder_lift=2、elbow_flex=3、wrist_flex=4、wrist_roll=5、gripper=6 です。コマンドは gripper(6) から順に「このモーターだけつないで Enter」と聞いてくるので、モーターは毎回1個だけつなぎます。モーターのコネクタは非常に硬いので、抜き差しはケーブルではなくコネクタの根元をつまんで行います。

```powershell
cd "$env:USERPROFILE\Desktop\SO-101"
.venv\Scripts\activate
# フォロワー（例：COM3・12V。COM番号は自分の環境に合わせて変える）
lerobot-setup-motors --robot.type=so101_follower --robot.port=COM3
# リーダー（例：COM4・5V）
lerobot-setup-motors --teleop.type=so101_leader --teleop.port=COM4
```

```
Connect the controller board to the 'gripper' motor only and press enter.
'gripper' motor id set to 6
...
'shoulder_pan' motor id set to 1
```

1個設定するたびに、本体にID番号のシールを貼りました。組み立てで迷わなくなります。所要時間は約25分です。

<div class="photo-row fit">
  <figure class="r-3x4"><img src="/static/images/blog/so101-lerobot-setup-to-imitation-learning/06-motor-single-connected.webp" alt="モーター1個をボードにつないだところ" width="1200" height="1600"><figcaption>モーター1個をボードにつないだところ</figcaption></figure>
  <figure class="r-4x3"><img src="/static/images/blog/so101-lerobot-setup-to-imitation-learning/07-motor-id-stickers.webp" alt="IDシールを貼ったリーダーのモーター（ギア比の違う箱が並ぶ）" width="1600" height="1200"><figcaption>IDシールを貼ったリーダーのモーター（ギア比の違う箱が並ぶ）</figcaption></figure>
</div>

小ネタ：STS3215はコネクタが2つあり、内部でつながっています（数珠つなぎ用）。通信は半二重UARTで、全モーターに送って宛先IDのモーターだけが応答する仕組みです。

## 組み立て

所要時間はリーダー約2時間（昼休憩込み）、フォロワー約55分でした。[SO-101 Robot Arm: Full Assembly (Step by Step)](https://www.youtube.com/watch?v=mFnJjWp-K-A) という動画が分かりやすかったです。

- 3Dプリント部品のはめ合いが悪い箇所がありました。
- タッピングネジは小さく、締めすぎると樹脂のネジ穴を潰します。

<div class="photo-row cols-2">
  <figure><img src="/static/images/blog/so101-lerobot-setup-to-imitation-learning/08-leader-assembled.webp" alt="完成したリーダー" width="1200" height="1600"><figcaption>完成したリーダー</figcaption></figure>
  <figure><img src="/static/images/blog/so101-lerobot-setup-to-imitation-learning/09-follower-assembled.webp" alt="完成したフォロワー" width="1200" height="1600"><figcaption>完成したフォロワー</figcaption></figure>
</div>

## キャリブレーション

全関節を可動域の真ん中にして Enter → 各関節を端から端まで動かす → Enter で保存、の流れです。

<figure><img src="/static/images/blog/so101-lerobot-setup-to-imitation-learning/10-calibration-pose.webp" alt="キャリブレーションの指定姿勢" width="1600" height="1200"><figcaption>キャリブレーションの指定姿勢</figcaption></figure>

```powershell
lerobot-calibrate --robot.type=so101_follower --robot.port=COM3 --robot.id=my_follower --robot.calibration_dir=.\calibration\so101_follower
lerobot-calibrate --teleop.type=so101_leader --teleop.port=COM4 --teleop.id=my_leader --teleop.calibration_dir=.\calibration\so101_leader
```

- `id`（my_follower / my_leader）は好きな名前でよいですが、以降も同じ名前を使います。
- 以降のコマンドにも毎回同じ `calibration_dir` を付けます。付けないと既定の場所を探しにいき、キャリブレーションのやり直しを求められます。

## テレオペ

黒いリーダーを手で動かすと、白いフォロワーが同じ姿勢で追従します（約60Hz）。キャリブレーションからここまで約30分でした。

```powershell
lerobot-teleoperate `
  --robot.type=so101_follower --robot.port=COM3 --robot.id=my_follower `
  --robot.calibration_dir=.\calibration\so101_follower `
  --robot.max_relative_target=10 `
  --teleop.type=so101_leader --teleop.port=COM4 --teleop.id=my_leader `
  --teleop.calibration_dir=.\calibration\so101_leader
```

初回は `--robot.max_relative_target` なしで動かし、モーターがタイムアウトで止まりました。

```
ConnectionError: Failed to disable torque after 6 tries on 'shoulder_pan' (motor ID 1): Operation timed out ...
```

`--robot.max_relative_target=10` で1回に動ける量を制限したら動きました。原因は過負荷か電流不足と見ています。

<figure class="post-video"><video src="/static/images/blog/so101-lerobot-setup-to-imitation-learning/so101-teleop.mp4" poster="/static/images/blog/so101-lerobot-setup-to-imitation-learning/so101-teleop-poster.webp" width="1280" height="720" controls muted playsinline preload="metadata"></video><figcaption>テレオペ（約20秒）</figcaption></figure>

## カメラ設置

カメラは2台です。

| 名前 | 機種 | index | 設定 |
|---|---|---|---|
| front（固定・真上から） | Buffalo BSW500MBK | 0 | 640x480・30fps・MJPG |
| wrist（手首） | InnoMaker 1080P USB2.0 UVC | 1 | 640x480・30fps・MJPG |

手首カメラを付けると、つかむ直前の物とグリッパーの位置関係が見えるので、固定カメラだけより位置ズレに強くなります。

- マウントは公式の Hex-Nut Mount（3Dプリントパーツに含まれていたもの）
- 手首カメラ基板の穴（Φ2.2mm）にはM3が通らず、M2だと印刷マウントの穴が大きくて効きませんでした。手元のネジで固定しましたが、ぐらつきは残っています。M2ボルト＋ナットで留めるのが確実そうです
- 配線は2mのUSB延長ケーブルを結束バンドでアームに沿わせました
- レンズを回して、つかむ位置付近にピントを合わせました
- 黒い机だと照明が反射して、手首カメラの映像が白飛びします（未対策）

<figure><img src="/static/images/blog/so101-lerobot-setup-to-imitation-learning/12-wrist-camera-on-arm.webp" alt="手首カメラを付けたアーム" width="1600" height="1200"><figcaption>手首カメラを付けたアーム</figcaption></figure>

<div class="photo-row cols-2 thumbs">
  <figure><img src="/static/images/blog/so101-lerobot-setup-to-imitation-learning/11-wrist-camera-kit.webp" alt="InnoMakerカメラ一式" width="1600" height="1200"><figcaption>InnoMakerカメラ一式</figcaption></figure>
  <figure><img src="/static/images/blog/so101-lerobot-setup-to-imitation-learning/13-wrist-camera-closeup.webp" alt="手首カメラのアップ" width="1600" height="1200"><figcaption>手首カメラのアップ</figcaption></figure>
</div>

カメラ番号は次のコマンドで確認します。`outputs\captured_images\` に保存される画像で、どの番号がどのカメラかを見分けます。

```powershell
lerobot-find-cameras opencv
```

カメラ2台つきのテレオペ（`--display_data=true` で rerun の画面に映像と関節のグラフが出ます）：

```powershell
lerobot-teleoperate `
  --robot.type=so101_follower --robot.port=COM3 --robot.id=my_follower `
  --robot.calibration_dir=.\calibration\so101_follower `
  --robot.max_relative_target=10 `
  --robot.cameras='{ front: {type: opencv, index_or_path: 0, width: 640, height: 480, fps: 30, fourcc: MJPG}, wrist: {type: opencv, index_or_path: 1, width: 640, height: 480, fps: 30, fourcc: MJPG}}' `
  --teleop.type=so101_leader --teleop.port=COM4 --teleop.id=my_leader `
  --teleop.calibration_dir=.\calibration\so101_leader `
  --display_data=true
```

2台同時だと `Failed to open OpenCVCamera(1)` で開けないことがあります。両方に `fourcc: MJPG` を指定し、2台のUSBを別のコントローラーのポートに分けたら開けました。

<figure class="post-video"><video src="/static/images/blog/so101-lerobot-setup-to-imitation-learning/so101-teleop-cameras.mp4" poster="/static/images/blog/so101-lerobot-setup-to-imitation-learning/so101-teleop-cameras-poster.webp" width="1086" height="720" controls muted playsinline preload="metadata"></video><figcaption>カメラ2台でのテレオペ画面（約38秒）</figcaption></figure>

## データ収集

タスクは「テープリールをつかんで緑のボードに置く」です。

まず Hugging Face にログインします（Write権限のトークンを貼る）。収録が終わるとデータセットは自動でHubにアップロードされます。

```powershell
hf auth login
# 例：自分のHugging Faceユーザー名に変える
$env:HF_USER = "your-hf-name"
```

```powershell
lerobot-record `
  --robot.type=so101_follower --robot.port=COM3 --robot.id=my_follower `
  --robot.calibration_dir=.\calibration\so101_follower `
  --robot.max_relative_target=10 `
  --robot.cameras='{ front: {type: opencv, index_or_path: 0, width: 640, height: 480, fps: 30, fourcc: MJPG}, wrist: {type: opencv, index_or_path: 1, width: 640, height: 480, fps: 30, fourcc: MJPG}}' `
  --teleop.type=so101_leader --teleop.port=COM4 --teleop.id=my_leader `
  --teleop.calibration_dir=.\calibration\so101_leader `
  --display_data=true `
  --dataset.repo_id="$env:HF_USER/so101_pick_place" `
  --dataset.num_episodes=50 `
  --dataset.single_task="Grab the tape reel and put it on the green board" `
  --dataset.streaming_encoding=true `
  --dataset.encoder_threads=2
```

- キー操作：→ 次のエピソードへ／← 撮り直し／Esc 終了
- LeRobot 0.7.0 はデータセット名の末尾に収録日時を自動で付けます（例：`so101_pick_place_20261122_164334`）。学習ではこのフルネームを指定します。

収録は2回に分けました。

| | エピソード数 | 中身 |
|---|---|---|
| ループ1（お試し） | 5 | 計3,525フレーム。流れを一周させるのが目的 |
| ループ2（本番） | 50 | 約17分、アップロード1.11GB |

ループ2では、つかみ方を毎回そろえ、リールの置き場所を5か所に決めて各10回ずつ収録しました。`max_relative_target` は推論と同じ10にそろえています（ループ1では収録20・推論10で、推論時の動きがぎこちなく見えたため）。

収録中に `Relative goal position magnitude had to be clamped to be safe.` というWARNINGが大量に出ますが、動作には問題ありません。`TorchCodec could not load the FFmpeg libraries` のWARNINGも、pyavで代わりに処理されるので無視して大丈夫です。

<figure class="post-video"><video src="/static/images/blog/so101-lerobot-setup-to-imitation-learning/so101-recording-loop1.mp4" poster="/static/images/blog/so101-lerobot-setup-to-imitation-learning/so101-recording-loop1-poster.webp" width="1164" height="720" controls muted playsinline preload="metadata"></video><figcaption>ループ1の収録画面（約3分15秒。早送り推奨）</figcaption></figure>

## 学習

方策は ACT（Action Chunking with Transformers）です。LLMと同じトランスフォーマーで、文章の代わりに画像と関節角度を入れ、次の言葉の代わりに次の動きを出します。一度に100コマ（約3.3秒分）の動きをまとめて予測します。

学習はローカルのGPU（RTX 4070 SUPER）で行いました。無料版Colab（T4）はかなり遅く、接続も切れやすいので使いませんでした。

Windowsでそのまま `lerobot-train` を使うと、開発者モードがOFFの場合は5,000ステップ目のチェックポイント保存で `OSError: [WinError 1314]` が出て止まります。シンボリックリンク `last` を作れないためです。開発者モードをONにすれば避けられますが、私は失敗を無視して続ける小さなラッパー `train_win.py` を作業フォルダに置いて使いました。このラッパーは自分で書いたのではなく、AIに作らせたものです。

```python
# train_win.py
import logging


def _patch_last_checkpoint_link():
    import lerobot.scripts.lerobot_train as lerobot_train

    original = lerobot_train.update_last_checkpoint

    def update_last_checkpoint_or_skip(checkpoint_dir):
        try:
            original(checkpoint_dir)
        except OSError as e:
            logging.warning("'last' のシンボリックリンクを作れなかったのでスキップします (%s)。", e)

    lerobot_train.update_last_checkpoint = update_last_checkpoint_or_skip
    return lerobot_train


if __name__ == "__main__":
    _patch_last_checkpoint_link().main()
```

本番（ループ2、既定の100,000ステップ）：

```powershell
# データセット名は収録時に付いたフルネーム（例：so101_pick_place_20261122_164334。自分のものに変える）
python train_win.py `
  --dataset.repo_id="$env:HF_USER/so101_pick_place_20261122_164334" `
  --policy.type=act `
  --output_dir=outputs/train/act_so101 `
  --job_name=act_so101 `
  --save_freq=5000 `
  --policy.device=cuda `
  --policy.repo_id="$env:HF_USER/act_so101_pick_place"
```

途中で止まったときに同じコマンドをもう一度流すと、`FileExistsError: Output directory ... already exists` になります。保存済みのチェックポイントから再開します（例：5,000ステップ目から）。

```powershell
python train_win.py `
  --config_path=outputs/train/act_so101/checkpoints/005000/pretrained_model/train_config.json `
  --resume=true
```

結果：

| | ステップ | 学習時間 |
|---|---|---|
| ループ1 | 20,000 | 約68分 |
| ループ2 | 100,000 | 約4時間10分（途中の記録からの推定） |

学習中はPCがスリープしないようにしておきます。

## 推論

学習したモデルで、フォロワーを自律で動かします（60秒・記録なし）。止めるときは Ctrl+C です。

```powershell
lerobot-rollout `
  --strategy.type=base `
  --policy.path="$env:HF_USER/act_so101_pick_place" `
  --robot.type=so101_follower --robot.port=COM3 --robot.id=my_follower `
  --robot.calibration_dir=.\calibration\so101_follower `
  --robot.max_relative_target=10 `
  --robot.cameras='{ front: {type: opencv, index_or_path: 0, width: 640, height: 480, fps: 30, fourcc: MJPG}, wrist: {type: opencv, index_or_path: 1, width: 640, height: 480, fps: 30, fourcc: MJPG}}' `
  --task="Grab the tape reel and put it on the green board" `
  --duration=60
```

ローカルのモデルを使う場合は `--policy.path=outputs/train/act_so101/checkpoints/100000/pretrained_model` にします（`last` フォルダが無い環境では番号付きのフォルダを指定）。

### 結果

- **ループ1（5エピソード・20,000ステップ）：1回中0回成功**。リールの穴にグリッパーの先が入るところまでは行くものの、持ち上げられず上下を繰り返しました。5エピソードでは想定どおりです。
- **ループ2（50エピソード・100,000ステップ）：2回中1回成功**。1回目は約31秒でリールを持ち上げ、36秒で緑のボードに置きました。2回目はつかむ前に空のまま置く動作をして失敗しました。

試行はまだ2回なので成功率と呼べるほどではありませんが、ループ1からははっきり良くなりました。

<div class="video-row">
<figure class="post-video"><video src="/static/images/blog/so101-lerobot-setup-to-imitation-learning/so101-inference-loop2.mp4" poster="/static/images/blog/so101-lerobot-setup-to-imitation-learning/so101-inference-loop2-poster.webp" width="1280" height="720" controls muted playsinline preload="metadata"></video><figcaption>本番モデルの成功例と失敗例（約1分19秒・2回分をつないだもの）</figcaption></figure>
<figure class="post-video"><video src="/static/images/blog/so101-lerobot-setup-to-imitation-learning/so101-inference-loop1.mp4" poster="/static/images/blog/so101-lerobot-setup-to-imitation-learning/so101-inference-loop1-poster.webp" width="1280" height="720" controls muted playsinline preload="metadata"></video><figcaption>ループ1の失敗例（約51秒）</figcaption></figure>
</div>

ACTは「つかめたか」を判定していません。リールが机に残っている画像を見ると、またつかみに行く動きを出すので、やり直しているように見えます。

## おわりに

SO-101を組み立てて、キャリブレーション・テレオペ・データ収集・ACT学習・実機推論までを一通り動かしました。50エピソードの学習で、2回中1回はリールをつかんで置くところまで来ています。次は、この流れを土台に、はじめに書いた二足歩行・人型ロボットの強化学習に進む予定です。
