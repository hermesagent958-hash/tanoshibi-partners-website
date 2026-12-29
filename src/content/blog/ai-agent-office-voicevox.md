---
title: "自分専用AIエージェントに遊び心を：ずんだもんたち5人が働くオフィス画面"
date: 2027-01-08
tags: ["AIエージェント", "VOICEVOX", "ずんだもん", "Hermes Agent"]
description: "自分専用のAIエージェントに、ずんだもんたち5人が働く「オフィス画面」を付けました。遊び心で作った画面の紹介と、AIの動きをキャラのセリフと VOICEVOX の声に変える仕組み、うるさくしないための調整を書きます。"
draft: false
image: "/static/images/blog/ai-agent-office-voicevox/eyecatch.jpg"
imageAlt: "オフィス画面の1コマ。四国めたん、東北イタコ、ずんだもん、春日部つむぎ、東北きりたんの5人がそれぞれの席にいて、つむぎが吹き出しで「やったー！一発で通ってうれしいな、きりたんありがとう！」と話している"
---

私の自分専用AIエージェントには、ずんだもんたち5人が働く「オフィス画面」があります。裏でAIの仕事が進むと、担当のキャラが吹き出しと声でしゃべります。

<figure class="post-video" style="max-width: none"><video controls playsinline preload="metadata" poster="/static/images/blog/ai-agent-office-voicevox/office-flow-poster.webp" width="1650" height="1020"><source src="/static/images/blog/ai-agent-office-voicevox/office-flow.mp4" type="video/mp4"></video><figcaption>オフィス画面の録画（音声あり）。頼んだ仕事が、めたん、つむぎ、きりたんの順に渡っていきます</figcaption></figure>

作ったきっかけは、単純な遊び心です。わちゃわちゃしてたほうが楽しそうだったので、一回やってみようかなと思って作りました。いろんな人と協力して、というような姿が見れると、より楽しいかなとも思いました。将来はこの画面を3Dにしたいのですが、まずは2Dで作りました。

自分専用なら、こんな遊びも好きに入れられます。この記事では、オフィス画面の紹介と、AIの動きをキャラのセリフと声に変える仕組みを書きます。

## オフィス画面の紹介

オフィス画面は、ずんだもんと声で話す[自作の窓口](/blog/zundamon-voice-ai-secretary/)の中にあります。パソコンでは会話の右に並べて出せるので、ずんだもんと話しながら、となりで働く4人を眺められます。

5人にはそれぞれ席があり、仕事に合わせて「作業中」「レビュー中」「見回り中」などの表示が変わります。キャラを押すと、持っている仕事の名前が出ます。仕事を2件持つと、頭の上に「担当2件」と出ます。

<figure class="post-video" style="max-width: none"><video controls playsinline preload="metadata" poster="/static/images/blog/ai-agent-office-voicevox/tsumugi-task-poster.webp" width="1650" height="900"><source src="/static/images/blog/ai-agent-office-voicevox/tsumugi-task.mp4" type="video/mp4"></video><figcaption>つむぎを押すと、いま持っている仕事の名前が出ます</figcaption></figure>

仕事を渡すときは、2人の掛け合いになります。つむぎがレビューをお願いすると、きりたんが答え、合格や差し戻しのときは、きりたんの言葉につむぎが返します。

## 5人のキャラとAIの役割

5人には、実際に動いているAIの役割を1つずつ割り当てています。

<figure><a href="/static/images/blog/ai-agent-office-voicevox/fig1-seats-roles.webp" target="_blank" rel="noopener"><img src="/static/images/blog/ai-agent-office-voicevox/fig1-seats-roles.webp" alt="図1：オフィス画面の5人の席とAIの役割。奥の左から、四国めたんが司令塔、東北イタコがCOO役。手前の左から、ずんだもんが会話役、春日部つむぎが作業役、東北きりたんがレビュー役" width="1600" height="1320" loading="lazy"></a><figcaption>図1：5人の席とAIの役割（押すと大きく表示）</figcaption></figure>

仕事は、1件ずつカードにして渡せます。カードにした仕事は、めたん、つむぎ、きりたんの順に渡ります。きりたんが直しを求めると、つむぎに戻ります。この3役の分け方は、[Kanban の記事](/blog/hermes-kanban-multi-agent/)に書きました。

イタコが受け持つCOO役は、定期的に起きて、やることがあれば自分から動くAIです。動き出すと、イタコの席が「見回り中」になります。

口調もキャラごとに決めています。めたんは少し高飛車なお嬢様、つむぎは明るく気さく、きりたんは丁寧語で少し毒舌です。

## AIの動きをキャラのセリフと声に変える仕組み

もとになっているのは、AIエージェント「Hermes Agent」の Kanban です。仕事をカードにして役の間で受け渡す機能で、着手や完了のたびに記録が残ります。オフィス画面は、その記録を読んでセリフと声に変えます。

<figure><a href="/static/images/blog/ai-agent-office-voicevox/fig2-event-to-voice.webp" target="_blank" rel="noopener"><img src="/static/images/blog/ai-agent-office-voicevox/fig2-event-to-voice.webp" alt="図2：Kanban の出来事が声になるまで。出来事が残る、オフィスが約5秒ごとに読む、話すキャラを決める、AIがセリフを書く、の順に進む。吹き出しと席の表示は通話していなくても出て、VOICEVOX の声は通話中だけ流れる" width="1600" height="1888" loading="lazy"></a><figcaption>図2：Kanban の出来事が、キャラの吹き出しと声になるまで（押すと大きく表示）</figcaption></figure>

オフィス画面は Kanban の記録を読むだけで、書き込みはしません。**AIの仕事には手を加えず、横から眺める作り**なので、あとから足せました。

セリフは、小さめのAIモデルの Claude Haiku に40字くらいまでで書かせています。たとえば、素数を数える仕事では、つむぎがこう話しました。

> 始めるとき：「よっしゃ、まずは素数をふるいで数え始めるね！」
>
> 合格したとき：「やったー！一発で通ってうれしいな、きりたんありがとう！」

はじめは、キャラの会話が不自然でした。自然にするために、次の3つを変えました。

- **仕事の中身を渡す**：仕事のまとめや差し戻しの理由を渡し、そこに書いていないことは言わせない
- **直前のセリフも渡す**：前の人の言葉を受けて話せるようにする
- **2人分をまとめて書かせる**：掛け合いの場面では、2人のセリフを1回で書かせる

できたセリフは、無料の読み上げソフト [VOICEVOX](https://voicevox.hiroshiba.jp/) で、キャラごとの声にします。

## うるさくしないための調整

わちゃわちゃさせたくて作ったものの、ずっとしゃべられると、ずんだもんとの会話のじゃまになります。そこで、次のように絞りました。

- **話すのは節目だけ**：着手、レビュー、差し戻し、完了、確認待ちなどで話す。途中経過はしゃべらない
- **声は通話中だけ**：ずんだもんと通話していないときは、吹き出しだけにする
- **小さい音で流す**：オフィスの声の音量は35%にする
- **会話の切れ目に流す**：私とずんだもんの両方が2.5秒ほど黙ったら流す。会話が続くときは、待つほど短い切れ目でも流す。途中でずんだもんが話し始めたら止める

スピーカーで聞くと、キャラの声をマイクが拾うことがあります。きりたんの「一回で通りましたね。」が、私の「1階で通りましたね。」という発言になり、ずんだもんが返事をしてしまいました。

オフィスの声が流れる間だけマイクを止める設定も作りましたが、その間は私も話しかけられません。私は設定を切って、基本はヘッドセットで使うつもりです。

## おわりに

オフィス画面は、明らかに不必要な機能です。だけど、こういう楽しさが、個人開発では重要かなと思いました。

ちょっとだけ機能的なところもあります。AIの仕事の流れを可視化できたので、意図してない動きを見つけやすかったです。

## クレジット

音声：VOICEVOX:ずんだもん、VOICEVOX:四国めたん、VOICEVOX:春日部つむぎ、VOICEVOX:東北きりたん

立ち絵：ずんだもん 坂本アヒル「ずんだもん立ち絵素材」、四国めたん 坂本アヒル「四国めたん立ち絵素材」、東北イタコ・東北きりたん 東北ずん子・ずんだもんプロジェクト公式イラスト、春日部つむぎ「春日部つむぎ(坂本アヒル式) Live2Dモデル」（イラスト：坂本アヒル、モデリング：株式会社Live2D/nizima ACTION!!、KASUKABEproject）
