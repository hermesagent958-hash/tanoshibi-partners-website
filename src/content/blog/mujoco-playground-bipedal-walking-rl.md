---
title: "強化学習で二足歩行を学習させる：MuJoCo Playground で四足 Go1 から二足ロボットへ、報酬を変えて歩き方を比べるまで"
date: 2026-12-20
tags: ["ロボット", "強化学習", "MuJoCo", "フィジカルAI"]
description: "MuJoCo Playground の公式ノートブックで、四足ロボット Go1 の歩行を Colab で学習し、二足ロボット Berkeley Humanoid の歩行を WSL2＋RTX 4070 SUPER で学習した記録です。報酬を変えて学習し直し、歩き方がどう変わるかも比べました。コードと、つまずいた点を書いています。"
draft: true
image: "/static/images/blog/mujoco-playground-bipedal-walking-rl/eyecatch.jpg"
imageAlt: "シミュレーションで歩く四足ロボット Go1（左）と二足ロボット Berkeley Humanoid（右）"
---

## はじめに

小型の二足ロボット「XGO-Duck」に、自分で強化学習したモデルを載せて歩かせたいと考えています。その前に、シミュレーションの中で「強化学習で歩かせる」流れを一通り自分の手で回しました。この記事はその記録です。

- まず Google Colab で、四足ロボット Unitree Go1 の歩行を公式ノートブックのまま学習しました
- 次に自分の PC（WSL2＋RTX 4070 SUPER）に場所を移し、二足ロボット Berkeley Humanoid の歩行を学習しました
- 最後に、報酬（ロボットに何をほめるか）を変えて学習し直し、歩き方がどう変わるかを比べました

学習のアルゴリズムは、どれも PPO（Proximal Policy Optimization）です。調べてみると、PPO は強化学習の手法のひとつで、ロボットが試しに動いてみて、報酬が多かった（ほめられた）動きを少しずつ増やしていくものらしいです。1回の学習で動き方を大きく変えすぎないように抑えるのが特徴で、そのぶん学習が安定しやすいようです。XGO-Duck の公式の歩行モデルも PPO で学習されています（[xgoduck_rl](https://github.com/LuwuDynamics/xgoduck_rl)）。

<figure class="post-video"><video controls playsinline preload="metadata" poster="/static/images/blog/mujoco-playground-bipedal-walking-rl/bipedal-walk-poster.webp" width="640" height="480"><source src="/static/images/blog/mujoco-playground-bipedal-walking-rl/bipedal-walk.mp4" type="video/mp4"></video><figcaption>自分の PC で学習した二足ロボットの歩行（20秒）。前に 1.0 m/s で進むように指令しています</figcaption></figure>

### 参考にしたもの

- [MuJoCo Playground（公式 GitHub）](https://github.com/google-deepmind/mujoco_playground)
- [公式の歩行ノートブック locomotion.ipynb（Colab で開く）](https://colab.research.google.com/github/google-deepmind/mujoco_playground/blob/main/rss2025/learning/notebooks/locomotion.ipynb)：この記事のコードは、このノートブックの「Bipedal」の節を元にしています
- [CUDA on WSL User Guide（NVIDIA 公式）](https://docs.nvidia.com/cuda/wsl-user-guide/index.html)

## 環境

- Colab：GPU は T4
- PC：RTX 4070 SUPER（VRAM 12GB）、WSL2 の Ubuntu 26.04.1 LTS、NVIDIA ドライバ 610.88
- Python 3.12.15（uv で作った仮想環境）
- jax 0.12.1、playground 0.2.0、mujoco 4.1.0、mujoco-mjx 4.1.0、warp-lang 1.19.0、brax 0.14.2、flax 0.12.12

## Colab で四足ロボット Go1 を歩かせる

公式の歩行ノートブックを開き、ランタイムを T4 GPU にして、上から順にセルを実行します。四足の節の環境名は `Go1JoystickFlatTerrain` で、速度の指令（前後・左右・旋回）に従って歩くように学習します。PPO の設定はノートブックの中で公式のおすすめ値が読み込まれます。

```python
from mujoco_playground.config import locomotion_params
ppo_params = locomotion_params.brax_ppo_config(env_name)
```

### つまずいた点：新しい JAX で消えた関数

学習のセルが `AttributeError: jax.core.get_opaque_trace_state was deprecated in JAX v0.10.0 and removed in JAX v0.11.0.` で止まりました。brax が使っている関数が、新しい JAX で消えているためです。学習のセルの前で、消えた2つの関数を補うと動きました。

```python
import jax
import jax.numpy as jnp
import jax.extend.core

if not hasattr(jax.core, "get_opaque_trace_state"):
    jax.core.get_opaque_trace_state = jax.extend.core.get_opaque_trace_state

if not hasattr(jax, "device_put_replicated"):
    def _device_put_replicated(x, devices):
        mesh = jax.sharding.Mesh(devices, ("x",))
        sharding = jax.sharding.NamedSharding(mesh, jax.sharding.PartitionSpec("x"))
        return jax.tree_util.tree_map(
            lambda leaf: jax.device_put(jnp.stack([leaf] * len(devices)), sharding), x)
    jax.device_put_replicated = _device_put_replicated
```

### つまずいた点：warp-lang is not installed

学習のあと、評価用の環境を作るセルが `RuntimeError: warp-lang is not installed. Cannot use WARP implementation of MJX.` で止まりました。

- playground 0.2.0 の Go1 と Berkeley Humanoid の既定の設定は、物理計算に NVIDIA Warp 版（`impl="warp"`）を使います
- MJX は、import された時点で Warp が使えるかを1回だけ調べて、結果を覚えるようです。ノートブックでは MJX を import したあとのセルで warp-lang が入るので、ランタイムを再起動しない限り「使えない」のままになると考えられます
- 学習のセルでは JAX 版に切り替えていましたが、このセルでは `registry.get_default_config(env_name)` で設定を取り直したため、既定の Warp 版に戻っていました

評価用の環境も JAX 版で作るようにして先に進めました。いちばん小さい直し方は、設定を取り直した行のあとに `env_cfg.impl = "jax"` を1行足すことです。

### 学習の結果

T4 で、コンパイル（jit）に10分42秒、学習に52分16秒かかりました。約2億ステップで、評価の報酬は 28.551 です。1.5億ステップあたりから、ほぼ横ばいになりました。

<figure><img src="/static/images/blog/mujoco-playground-bipedal-walking-rl/go1-learning-curve.webp" alt="Go1 の学習曲線。横軸が環境のステップ数、縦軸が1エピソードの報酬で、約2億ステップで 28.551" width="876" height="744" loading="lazy"><figcaption>Go1 の学習曲線。縦の棒は評価のばらつき</figcaption></figure>

### 学習できたのに、伏せてしまった

学習は収束していたのに、再生するとロボットが崩れて伏せてしまいました。原因は再生のセルの指令です。旋回の速さ `yaw_vel` の初期値が 3.14 rad/s で、学習した範囲（±1.2 rad/s）の外でした。学習で一度も経験していない速さでその場で回れと言われて、崩れていました。

指令を `x_vel = 1.0`、`y_vel = 0.0`、`yaw_vel = 0.0`（前に 1.0 m/s）にすると、まっすぐ歩きました。旋回を含む指令でも歩けました。

<div class="video-row">
<figure class="post-video"><video controls playsinline preload="metadata" poster="/static/images/blog/mujoco-playground-bipedal-walking-rl/go1-fail-poster.webp" width="958" height="716"><source src="/static/images/blog/mujoco-playground-bipedal-walking-rl/go1-fail.mp4" type="video/mp4"></video><figcaption>旋回 3.14 rad/s の指令で崩れて伏せる</figcaption></figure>
<figure class="post-video"><video controls playsinline preload="metadata" poster="/static/images/blog/mujoco-playground-bipedal-walking-rl/go1-walk-poster.webp" width="954" height="714"><source src="/static/images/blog/mujoco-playground-bipedal-walking-rl/go1-walk.mp4" type="video/mp4"></video><figcaption>前に 1.0 m/s の指令で歩く。矢印が指令の向き</figcaption></figure>
</div>

## 二足は自分の PC（WSL2）へ

二足の節も Colab で進めるつもりでしたが、Colab の GPU の利用上限に達して使えなくなりました。そこで、手元の PC で学習することにしました。

MuJoCo Playground は JAX で動き、JAX の GPU 版は Linux 向けなので、Windows の WSL2 を使います。GPU のドライバは Windows 側にだけ入れ、WSL の中には Linux 用のドライバを入れません（NVIDIA の公式ガイドのとおり）。WSL の中で `nvidia-smi` に GPU が出れば準備できています。

```bash
nvidia-smi
curl -LsSf https://astral.sh/uv/install.sh | sh
mkdir -p ~/physical_ai_rl && cd ~/physical_ai_rl
uv venv && source .venv/bin/activate
uv pip install "jax[cuda12]"
python -c "import jax; print(jax.devices())"
```

`[CudaDevice(id=0)]` と出れば、JAX から GPU が使えています。作業フォルダは WSL の中（`~/`）に置きます。`/mnt/c/...` の下は遅いためです。ここまでは約10分でした。

### VS Code から WSL につなぐ

コードの編集には VS Code を使いました。私の WSL は VS Code の WSL 拡張が使えない設定にしているため、WSL の中に SSH サーバーを立て、自分の PC の中だけで待ち受けるようにして、VS Code の Remote - SSH でつなぎました。つまずいたのは2点です。

- `ssh-keygen` の「Enter file in which to save the key」の質問にファイル名を入れてしまい、鍵が別の場所に保存されました。質問には何も打たずに Enter で進めます
- WSL 側の `~/.ssh/authorized_keys` に公開鍵を登録する手順を飛ばしていて、鍵で入れませんでした

## 二足ロボット Berkeley Humanoid を学習する

ライブラリは版を固定して入れました。

```bash
uv pip install "jax[cuda12]==0.12.1" "playground==0.2.0" "mujoco==4.1.0" "mujoco-mjx[warp]==4.1.0" "brax==0.14.2" "flax==0.12.12" mediapy matplotlib imageio-ffmpeg
sudo apt install -y libegl1
python -c "import jax, warp, mujoco.mjx.warp as w; print(jax.devices(), warp.__version__, w.WARP_INSTALLED)"
```

最後の行が `[CudaDevice(id=0)] 1.19.0 True` なら、GPU と Warp 版の物理計算が使えます。ここでは import の前に warp-lang が入っているので、Colab のような Warp のエラーは出ません。`libegl1` は、画面なしで動画を描くためのライブラリです。

ノートブックの二足の節を、小さな Python ファイルに分けました。環境名は `BerkeleyHumanoidJoystickFlatTerrain`（平地の二足歩行）です。

### 共通の準備（bp_setup.py）

報酬の設定と、環境の作り方をここにまとめています。下の値は環境の既定値です。「追加の報酬」の3項目は、あとで報酬を変えて比べるときに足したもので、0 なら効きません。

```python
# bp_setup.py : 共通の準備（報酬の設定・環境の作成・JAX互換パッチ）
import json
import os

os.environ.setdefault("MUJOCO_GL", "egl")                             # 画面なしで描画（WSL）
os.environ.setdefault("XLA_PYTHON_CLIENT_PREALLOCATE", "false")       # GPUメモリを最初に全部取らない
os.environ.setdefault("XLA_FLAGS", "--xla_gpu_triton_gemm_any=True")

import jax
import jax.extend.core
import jax.numpy as jnp
import mujoco.mjx.warp as mjxw
from mujoco_playground import registry
from mujoco_playground._src.locomotion.berkeley_humanoid import joystick as _bh_joystick

ENV_NAME = "BerkeleyHumanoidJoystickFlatTerrain"   # 平地の二足歩行
IMPL = "warp" if mjxw.WARP_INSTALLED else "jax"
RUN_NAME = "bp_run1"                               # 結果は outputs/<RUN_NAME>/ に保存
OUT_DIR = f"outputs/{RUN_NAME}"
os.makedirs(OUT_DIR, exist_ok=True)

# ===== 報酬の設定 =====
# 1ステップ（0.02秒）ごとに「各項目の値 × 重み」の合計が報酬（合計がマイナスなら0）。
# プラス＝その動きが得、マイナス＝罰。
SCALES = {
    "tracking_lin_vel": 1.0,        # 指令した前後・左右の速度に近いほど＋
    "tracking_ang_vel": 0.5,        # 指令した旋回速度に近いほど＋
    "lin_vel_z": 0.0,               # 胴の上下の速さ
    "ang_vel_xy": -0.15,            # 胴の横揺れ・前後揺れ
    "orientation": -1.0,            # 胴の傾き
    "base_height": 0.0,             # 胴の高さのずれ
    "torques": -2.5e-5,             # 関節トルク
    "action_rate": -0.01,           # 指令の急な変化
    "energy": 0.0,                  # 消費エネルギー
    "feet_air_time": 2.0,           # 足が0.2〜0.5秒浮いてから着地
    "feet_phase": 1.0,              # 決まったリズムで足を上げ下げ
    "feet_slip": -0.25,             # 着地中の足の滑り
    "feet_clearance": 0.0,          # 振り足の高さのずれ
    "feet_height": 0.0,             # 1歩ごとの足の最高点のずれ
    "pose": -1.0,                   # 立ち姿勢からの関節のずれ
    "joint_deviation_knee": -0.1,   # 膝のずれ
    "joint_deviation_hip": -0.25,   # 股関節のずれ
    "dof_pos_limits": -1.0,         # 関節の可動範囲の端
    "stand_still": 0.0,             # 止まれの指令で動く
    "alive": 0.0,                   # 転ばずにいる
    "termination": -1.0,            # 転倒
    # 追加の報酬（元の環境には無い項目）
    "forward_speed": 0.0,           # 胴の前方への速さ
    "jump_height": 0.0,             # 胴の高さが jump_base_height を超えた分
    "up_velocity": 0.0,             # 胴が上へ動く速さ
}
REWARD_PARAMS = {
    "tracking_sigma": 0.5,          # 速度のずれへの厳しさ
    "base_height_target": 0.5,      # base_height の目標 m
    "max_foot_height": 0.1,         # 足を上げる目標の高さ m
    "forward_speed_max": 2.0,       # forward_speed の上限 m/s
    "jump_base_height": 0.55,       # jump_height の基準 m（立ち姿勢は約0.515 m）
}
COMMANDS = {                        # 学習中にランダムに出す速度指令の範囲
    "lin_vel_x": [-1.0, 1.0],
    "lin_vel_y": [-1.0, 1.0],
    "ang_vel_yaw": [-1.0, 1.0],
}
NOISE_LEVEL = 1.0                   # 観測ノイズの強さ


# ---- 追加の報酬を、環境の報酬計算に足す ----
_original_get_reward = _bh_joystick.Joystick._get_reward


def _get_reward_with_extra(self, data, action, info, metrics, done, first_contact, contact):
    rewards = _original_get_reward(self, data, action, info, metrics, done, first_contact, contact)
    rc = self._config.reward_config
    rewards["forward_speed"] = jnp.clip(self.get_local_linvel(data)[0], 0.0, rc.forward_speed_max)
    rewards["jump_height"] = jnp.clip(data.qpos[2] - rc.jump_base_height, 0.0, None)
    rewards["up_velocity"] = jnp.clip(self.get_global_linvel(data)[2], 0.0, None)
    return rewards


_bh_joystick.Joystick._get_reward = _get_reward_with_extra

# ---- brax 0.14.2 が使う、JAX 0.11 以降で消えた関数を補う ----
if not hasattr(jax.core, "get_opaque_trace_state"):
    jax.core.get_opaque_trace_state = jax.extend.core.get_opaque_trace_state
if not hasattr(jax, "device_put_replicated"):
    def _device_put_replicated(x, devices):
        mesh = jax.sharding.Mesh(devices, ("x",))
        sharding = jax.sharding.NamedSharding(mesh, jax.sharding.PartitionSpec("x"))
        return jax.tree_util.tree_map(
            lambda leaf: jax.device_put(jnp.stack([leaf] * len(devices)), sharding), x)
    jax.device_put_replicated = _device_put_replicated


def load_env(naconmax=None):
    """既定の設定に上の報酬の設定を反映して環境を作る"""
    cfg = registry.get_default_config(ENV_NAME)
    cfg.impl = IMPL
    if naconmax:
        cfg.naconmax = naconmax   # 再生（1体だけ）用に接触の上限を小さく
    for key, val in SCALES.items():
        cfg.reward_config.scales[key] = val
    for key, val in REWARD_PARAMS.items():
        cfg.reward_config[key] = val
    for key, val in COMMANDS.items():
        cfg[key] = val
    cfg.noise_config.level = NOISE_LEVEL
    return registry.load(ENV_NAME, config=cfg), cfg


def save_settings():
    """学習に使った設定を outputs/<RUN_NAME>/reward_settings.json に残す"""
    with open(f"{OUT_DIR}/reward_settings.json", "w") as f:
        json.dump({"run": RUN_NAME, "scales": SCALES, "reward_params": REWARD_PARAMS,
                   "commands": COMMANDS, "noise_level": NOISE_LEVEL}, f, indent=1)


if __name__ == "__main__":
    print("devices:", jax.devices())
    print("impl:", IMPL, " out_dir:", OUT_DIR)
```

`XLA_PYTHON_CLIENT_PREALLOCATE=false` は、JAX が GPU メモリを最初に全部取らないようにする設定です。Warp 版の物理計算と GPU メモリを取り合わないようにしています。

### 学習（bp_train.py）

PPO の設定は、自分では値を決めず、公式のプログラムと初期値（既定の設定）をそのまま使いました。主な値は、合計1.5億ステップ、同時に動かすロボット 8192 体、学習率 0.0003、割引率 0.97 です。

調べてみると、学習率は、1回の学習でネットワークの中身（重み）をどれくらい大きく書き換えるか、という歩幅のような値らしいです。大きいと早く覚えるかわりに行き過ぎて不安定になりやすく、小さいと安定するかわりに時間がかかるようです。0.0003 は、少しずつ直していく小さめの値ということになります。

割引率は、先の未来にもらえる報酬を、今の報酬と比べてどれくらい大事に見るかを決める値らしいです。1 に近いほど遠い先の報酬まで大事にし、小さいほど目の前の報酬を重く見るようです。この環境は 0.02 秒ごとに1ステップ進むので、0.97 だと1ステップ先の報酬は 0.97 倍、2ステップ先は 0.97×0.97 倍と少しずつ軽くなり、0.5 秒ほど先の報酬は半分くらいの重さで数える計算になります。

```python
# bp_train.py : PPOで学習し、進捗CSVと学習済みパラメータを保存する
from bp_setup import *
import csv
import functools
import time
from brax.io import model
from brax.training.agents.ppo import networks as ppo_networks
from brax.training.agents.ppo import train as ppo
from mujoco_playground import wrapper
from mujoco_playground.config import locomotion_params

env, env_cfg = load_env()
save_settings()

# ---- 学習設定（公式のおすすめ値）----
ppo_params = locomotion_params.brax_ppo_config(ENV_NAME)
train_params = dict(ppo_params)
del train_params["network_factory"]
network_factory = functools.partial(ppo_networks.make_ppo_networks, **ppo_params.network_factory)

# ---- 進捗の記録（評価のたびに呼ばれる）----
t0 = time.time()
rows = []


def progress(step, metrics):
    rows.append({"step": int(step), "reward": float(metrics["eval/episode_reward"]),
                 "reward_std": float(metrics.get("eval/episode_reward_std", 0.0)),
                 "minutes": round((time.time() - t0) / 60, 1)})
    print(rows[-1], flush=True)
    with open(f"{OUT_DIR}/progress.csv", "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        w.writeheader()
        w.writerows(rows)


def save_latest(step, make_policy, params):   # 途中経過も保存
    model.save_params(f"{OUT_DIR}/params_latest.pkl", params)


# ---- 学習 ----
make_inference_fn, params, metrics = ppo.train(
    environment=env,
    eval_env=registry.load(ENV_NAME, config=env_cfg),
    wrap_env_fn=wrapper.wrap_for_brax_training,
    network_factory=network_factory,
    randomization_fn=registry.get_domain_randomizer(ENV_NAME),
    progress_fn=progress,
    policy_params_fn=save_latest,
    seed=0,
    **train_params,
)
model.save_params(f"{OUT_DIR}/params.pkl", params)
print(f"完了: {OUT_DIR}/params.pkl  {(time.time() - t0) / 60:.1f} 分")
```

`randomization_fn` は、摩擦や質量などを環境ごとにばらつかせる設定（ドメインランダム化）です。

学習は時間がかかるので、ターミナルや SSH が切れても止まらないように `nohup` で裏で動かしました。

```bash
nohup python bp_train.py > bp_train.log 2>&1 &
```

### 学習の結果

RTX 4070 SUPER（Warp 版・8192体）で、1.5億ステップ（設定値）の学習が約27分で終わりました。最後の評価の報酬は 26.00 です。約1.15億ステップから先は 25〜26 で横ばいになりました。

<figure><img src="/static/images/blog/mujoco-playground-bipedal-walking-rl/bipedal-learning-curve.webp" alt="Berkeley Humanoid の学習曲線。最後の評価の報酬は 26.00" width="768" height="576" loading="lazy"><figcaption>Berkeley Humanoid の学習曲線。縦の棒は評価のばらつき</figcaption></figure>

### 歩かせて動画にする：GPU メモリ不足

学習したモデルで歩かせて動画にするところで、`RESOURCE_EXHAUSTED`（GPU メモリ不足）で止まりました。

原因は、接触（足と床など）の数の上限 `naconmax` です。既定の値は学習用（8×8192）なので、1体だけ動かす再生でも、1ステップの状態が約10MB になります。動画を作るために1000ステップ分の状態を貯めると、12GB の GPU があふれました。再生のときだけ `naconmax=128` にすると、学習をやり直さずに動画まで作れました。

再生の主な部分です。学習したときと同じ形のネットワークを作り、保存したパラメータを入れて、前に 1.0 m/s の指令で最大1000ステップ（20秒）歩かせます。

```python
env, env_cfg = load_env(naconmax=128)   # 1体だけなので接触の上限を小さく
jit_reset = jax.jit(env.reset)
jit_step = jax.jit(env.step)

state = jit_reset(jax.random.PRNGKey(1))
obs_size = jax.tree_util.tree_map(lambda x: x.shape, state.obs)
net = ppo_networks.make_ppo_networks(
    obs_size, env.action_size,
    preprocess_observations_fn=running_statistics.normalize,
    **locomotion_params.brax_ppo_config(ENV_NAME).network_factory)
params = model.load_params(f"{RUN_DIR}/params.pkl")
policy = jax.jit(ppo_networks.make_inference_fn(net)(params, deterministic=True))

command = jnp.array([1.0, 0.0, 0.0])                  # 前後 m/s・左右 m/s・旋回 rad/s
state.info["phase_dt"] = 2 * jnp.pi * env.dt * 1.5   # 歩行リズム（公式ノートブックと同じ）
state.info["phase"] = jnp.array([0, jnp.pi])          # 左右の足を半周期ずらす
rng = jax.random.PRNGKey(1)
rollout = []
for i in range(env_cfg.episode_length):
    act_rng, rng = jax.random.split(rng)
    action, _ = policy(state.obs, act_rng)
    state = jit_step(state, action)
    if state.done:
        break
    state.info["command"] = command
    rollout.append(state)
```

20秒の最後まで転ばずに、上体を立てたまま左右の足を交互に上げて前に進みました（下の動画。記事の最初と同じものです）。膝を曲げた低い姿勢で、歩幅は小さく、ときどきヨチヨチした小刻みな足運びになります。

<figure class="post-video"><video controls playsinline preload="metadata" poster="/static/images/blog/mujoco-playground-bipedal-walking-rl/bipedal-walk-poster.webp" width="640" height="480"><source src="/static/images/blog/mujoco-playground-bipedal-walking-rl/bipedal-walk.mp4" type="video/mp4"></video><figcaption>自分の PC で学習した二足ロボットの歩行（20秒）。前に 1.0 m/s で進むように指令しています</figcaption></figure>

## 報酬を変えて、歩き方を比べる

最後に、報酬を変えると歩き方がどう変わるかを試しました。ねらいは「飛び跳ねるような動き」です。`bp_setup.py` の報酬の設定を書き換え、`RUN_NAME` を変えて、同じ設定で学習し直します。

| 学習 | 変えたところ | 最後の評価の報酬 |
|---|---|---|
| bp_run1 | 元の報酬（上のコードのまま） | 26.00 |
| bp_run2 | `lin_vel_z`（胴の上下の速さ）0 → 0.3、`jump_height`（胴の高さ）0 → 0.3 | 26.22 |
| bp_run3 | `lin_vel_z` 0 → 0.6、`jump_height` 0 → 0.5、`up_velocity`（胴が上へ動く速さ）0 → 0.5 | 34.49 |

最初は `lin_vel_z` と `jump_height` を 1.0 にしましたが、報酬が伸びなかったので途中でやめ、0.3 に下げて学習し直しました（bp_run2）。bp_run2 の動画ではあまり跳ねず、歩き方はほとんど変わりませんでした。そこで、上向きの速さの報酬も足して値を上げました（bp_run3）。

<figure><img src="/static/images/blog/mujoco-playground-bipedal-walking-rl/reward-compare-curve.webp" alt="bp_run1・bp_run2・bp_run3 の学習曲線を重ねたグラフ。最後の値は 26.00、26.22、34.49" width="768" height="576" loading="lazy"><figcaption>3回の学習曲線を重ねたもの</figcaption></figure>

bp_run3 の報酬は最後に 34.49 まで上がっています。ただし、報酬の項目を足すと合計の物差しも変わるので、高さをそのまま比べても「良く歩けた」とは言えません。比べるのは、曲線の上がり方の形と、実際の歩き方です。

<figure class="post-video" style="max-width: none"><video controls playsinline preload="metadata" poster="/static/images/blog/mujoco-playground-bipedal-walking-rl/reward-compare-walk-poster.webp" width="1920" height="480"><source src="/static/images/blog/mujoco-playground-bipedal-walking-rl/reward-compare-walk.mp4" type="video/mp4"></video><figcaption>左から bp_run1・bp_run2・bp_run3。前に 1.0 m/s の指令で、正面から映したもの（20秒）</figcaption></figure>

bp_run3 では、両足がそろって地面から離れる瞬間が何度も出て、小さく跳ねながら前に進む歩き方に変わりました。跳ぶ高さはわずかで、踏み切りも片足が少し先に離れることが多く、両足をそろえた大きなジャンプにはなりませんでした。

## おわりに

公式のノートブックを動かすところから始めて、四足 Go1 を Colab で、二足 Berkeley Humanoid を自分の PC で学習し、報酬を変えて歩き方を比べるところまで進めました。RTX 4070 SUPER では、二足の学習1回が約27分で終わるので、報酬を変えて何度も試せます。

一方で、報酬を足しても、ねらった動き（跳ねる）がすぐに出るわけではありませんでした。0.3 に下げて学習し直した bp_run2 では歩き方がほとんど変わらず、値を上げて上向きの速さの報酬も足した bp_run3 で、ようやく小さく跳ねる動きが出ました。合計の報酬の値だけを見ず、動画で確かめることが大事だと分かりました。

次は、XGO-Duck の実機を組み立てて、公式の学習済みモデルで歩かせます。
