# /lab/obj/ の立体データの出どころ

どれも Poly Haven(https://polyhaven.com)のモデルで、ライセンスは CC0(権利放棄)。
glTF(1k)から、形だけを取り出して作品用の .bin に直した(面を寄せ、表面に4万点を打った)。質感の画像は使っていない。

| ファイル | 元のモデル | 外した部品 |
|---|---|---|
| camera01.bin | Camera 01 | ストラップ |(2026-12-06 から使っていない: 写真用カメラが α7 IV と2つになっていたため。本人)
| megaphone.bin | Megaphone 01 | — |(2026-12-06 に camera01 の代わりに足した)
| vintagevideocamera.bin | Vintage Video Camera | — |
| filmstripprojector8mm.bin | Filmstrip Projector 8mm | 電源コード・プラグ |
| classiclaptop.bin | Classic Laptop | — |
| television02.bin | Television 02 | — |
| plasticmonoblocchair01.bin | Plastic Monobloc Chair 01 | — |

## 2026-11-26 に足したもの(Sketchfab、CC BY 4.0)

作者の表示は About の一番下(本人の指定: 英語で、ごく小さく)。glb(テクスチャ 1024px の版)から形だけを取り出し、面を減らして .bin に直した。

| ファイル | 元のモデル | 作者 | 外した部品 |
|---|---|---|---|
| red.bin | RED Digital Cinema Weapon Dragon 8K Camera | Christopher Holloway (cholloway2392) | 回転台 |
| a7m4.bin | SONY A7M4 with GM1635 f2.8 | Metazeon | — |
| mbp.bin | macbook pro M3 16 inch 2024 | jackbaeten | — |
| vr50.bin | Rolad VR-50HD Multi-Format AV Mixer | JohnnyP | — |
| genelec.bin | Genelec 8340A RAW | holofichesystems | — |
| panton.bin | Panton Chair | Geof (gbb2116) | — |
| eames.bin | Vitra Eames Plastic Chair | furnny | — |

## 2026-12-08 試し(?gear=lp)

vvc.clean / vvc.lp1 / vvc.lp2 .edges.bin: Poly Haven「Vintage Video Camera」(CC0)の glTF を Blender で読み、重なった点をまとめ、ほぼ平らな辺を消して角度 30度以上の稜線だけにしたもの(clean)と、面を減らしたローポリの全ての辺(lp1 約5千本、lp2 約1.3千本)。いまのビデオカメラ(vintagevideocamera.s.bin)と同じ向き・大きさに合わせてある。
