# ひとひらの聖夜

**日本語** | [English](README.en.md)

Three.jsで作った、2分38秒のクリスマス短編映画です。画像、3Dモデル、音源のファイルは使わず、サンタもトナカイも雪の村も音楽も、すべてコードから生成しています。

[![サンタが村の夜空にMerry Christmasと書く場面](docs/cover.jpg)](https://kumi0708.github.io/hitohira-no-seiya/)

## 見る

- **[ブラウザで再生する](https://kumi0708.github.io/hitohira-no-seiya/)**：好きな角度から眺められます。パソコンのChromeがおすすめです（WebGL2が必要）。
- **[MP4をダウンロードする](https://github.com/kumi0708/hitohira-no-seiya/releases/latest)**：1920×1080、毎秒30コマ、音付きです。視点は固定です。

ブラウザ版は、場面の準備に10秒ほど、音楽の合成に30秒ほどかかります。音楽が間に合わないときは、できあがりしだい途中から鳴り始めます。

## 場面

<table>
<tr>
<td width="50%"><img src="docs/01-snowflake.jpg" alt="一片の雪の結晶から、物語が始まる"><br>一片の雪の結晶から、物語が始まる</td>
<td width="50%"><img src="docs/02-descent.jpg" alt="雪とともに、谷あいの村へ降りていく"><br>雪とともに、谷あいの村へ降りていく</td>
</tr>
<tr>
<td width="50%"><img src="docs/03-square.jpg" alt="雪だるまが待つ、静かな広場"><br>雪だるまが待つ、静かな広場</td>
<td width="50%"><img src="docs/04-midnight.jpg" alt="時計塔が真夜中を告げる"><br>時計塔が真夜中を告げる</td>
</tr>
<tr>
<td width="50%"><img src="docs/05-santa.jpg" alt="雪の稜線にサンタが現れる"><br>雪の稜線にサンタが現れる</td>
<td width="50%"><img src="docs/06-rednose.jpg" alt="先頭のトナカイの鼻が赤く灯る"><br>先頭のトナカイの鼻が赤く灯る</td>
</tr>
<tr>
<td width="50%"><img src="docs/07-ridge.jpg" alt="村の灯りをめざして出発"><br>村の灯りをめざして出発</td>
<td width="50%"><img src="docs/08-village.jpg" alt="光の尾を引いて村の上空へ"><br>光の尾を引いて村の上空へ</td>
</tr>
<tr>
<td width="50%"><img src="docs/09-moon.jpg" alt="満月を横切る影"><br>満月を横切る影</td>
<td width="50%"><img src="docs/10-clouds.jpg" alt="オーロラの下、雲海を駆ける"><br>オーロラの下、雲海を駆ける</td>
</tr>
<tr>
<td width="50%"><img src="docs/11-chimney.jpg" alt="贈り物は煙突へ"><br>贈り物は煙突へ</td>
<td width="50%"><img src="docs/12-lighting.jpg" alt="光の粒がツリーを包む"><br>光の粒がツリーを包む</td>
</tr>
<tr>
<td width="50%"><img src="docs/13-fireworks.jpg" alt="村じゅうが輝き、花火が上がる"><br>村じゅうが輝き、花火が上がる</td>
<td width="50%"><img src="docs/14-writing.jpg" alt="サンタが夜空に文字を書く"><br>サンタが夜空に文字を書く</td>
</tr>
</table>

<details>
<summary><b>この先は結末の種明かしです。映画を見てから開いてください</b></summary>

<table>
<tr>
<td width="50%"><img src="docs/15-giant.jpg" alt="空の向こうに、巨大な顔"><br>空の向こうに、巨大な顔</td>
<td width="50%"><img src="docs/16-wink.jpg" alt="村は、サンタの手の中のスノードームだった"><br>村は、サンタの手の中のスノードームだった</td>
</tr>
<tr>
<td width="50%"><img src="docs/17-wave.jpg" alt="画面の向こうへ手を振る"><br>画面の向こうへ手を振る</td>
<td width="50%"><img src="docs/18-room.jpg" alt="暖炉とツリーのある山荘"><br>暖炉とツリーのある山荘</td>
</tr>
<tr>
<td width="50%"><img src="docs/19-zoom.jpg" alt="山荘もまた村の中にある。無限に続くズーム"><br>山荘もまた村の中にある。無限に続くズーム</td>
<td width="50%"><img src="docs/20-ending.jpg" alt="メリークリスマス"><br>メリークリスマス</td>
</tr>
<tr>
<td width="50%"><img src="docs/free-room.jpg" alt="自由視点で山荘の中を見回す"><br>自由視点で山荘の中を見回す</td>
<td width="50%"></td>
</tr>
</table>

</details>

## 自由視点

再生中でも一時停止中でも、画面をドラッグするとカメラを自由に動かせます。

<table>
<tr>
<td width="50%"><img src="docs/free-ridge.jpg" alt="サンタの横顔に近づく"><br>サンタの横顔に近づく</td>
<td width="50%"><img src="docs/free-village.jpg" alt="別の角度から村を見下ろす"><br>別の角度から村を見下ろす</td>
</tr>
</table>

| 操作 | 動き |
| --- | --- |
| ドラッグ | 回転 |
| ホイール、2本指のピンチ | 拡大と縮小 |
| 右ドラッグ、Shift＋ドラッグ | 移動 |
| W A S D、Q E | 前後左右、上下に移動 |
| R | 視点を戻す |
| F | 自由視点の切り替え |
| スペース | 再生と一時停止 |
| ← → | 5秒戻る、5秒進む |

動きが重いときは、右下の画質を「軽い」にしてください。「自動」では、パソコンの性能に合わせて画質が変わります。

## 仕組み

- **造形**：サンタとトナカイは、数式で表した形（SDF）からポリゴンを作り、骨格を付けて動かしています。ひげや毛皮は、薄い層を重ねて表現しています。
- **画づくり**：1コマを、レンズの位置と時刻を少しずつずらして何度も描き、平均しています。ピントのぼけ、動きのぶれ、柔らかい影がこれで生まれます。
- **空**：雲、オーロラ、月、星はすべてシェーダーで描いています。
- **音楽**：「シチェドリク（キャロル・オブ・ザ・ベル）」「ジングルベル」「もろびとこぞりて」「きよしこの夜」の旋律を編曲し、鈴や風などの効果音と一緒にJavaScriptで合成しています。

| ファイル | 内容 |
| --- | --- |
| `src/film.js` | カット割りとカメラ、演出 |
| `src/santa.js`、`src/reindeer.js`、`src/sleigh.js` | 登場人物とそり |
| `src/village.js`、`src/room.js`、`src/tree.js`、`src/sky.js` | 村、山荘、ツリー、空 |
| `src/audio.js` | 音楽と効果音の合成 |
| `src/player.js` | 再生画面と自由視点 |

## 自分で組み立てる

Node.jsが必要です。MP4の書き出しにはGoogle Chromeも使います。

```bash
npm install
npm run build    # index.html を作る
npm run render   # MP4を書き出す（Apple M2で約1時間）
```

## ライセンス

[MITライセンス](LICENSE)です。`index.html` には [Three.js](https://github.com/mrdoob/three.js)（MITライセンス）が含まれています。
