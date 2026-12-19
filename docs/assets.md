# 素材来源与署名

本文保留项目已有的第三方素材来源、加工说明与重建线索。相关素材分别适用其原始许可，不因项目源码的许可声明而改变。

`src/journey.js` 管理任务条件和收支，`src/travel-desk.js` 管理交互，`src/boutique.js` 按需载入陈设和展台。`src/souvenirs.js` 生成六款纪念品、手绘金边餐具与饮品。`src/nature/merchant.glb` 可用 `uv run tools/build_hiker.py --merchant` 重建，头颈来源同下方旅行者。`src/regions/art/` 的餐点与客房道具来自 [Poly Haven CC0](https://polyhaven.com/license)：[可颂](https://polyhaven.com/a/croissant)、[蛋糕](https://polyhaven.com/a/carrot_cake)、[奇异果](https://polyhaven.com/a/food_kiwi_01)、[石榴](https://polyhaven.com/a/food_pomegranate_01)、[荔枝](https://polyhaven.com/a/food_lychee_01)、[苹果](https://polyhaven.com/a/food_apple_01)、[客床](https://polyhaven.com/a/GothicBed_01)、[皮箱](https://polyhaven.com/a/vintage_suitcase)、[座钟](https://polyhaven.com/a/mantel_clock_01) 和 [油灯](https://polyhaven.com/a/vintage_oil_lamp)。可选重建：`uv run tools/detail_assets.py croissant carrot_cake food_kiwi_01 food_pomegranate_01 food_lychee_01 food_apple_01`。

- `src/locomotion.js` 在真实步行与慢跑数据之间混合，应用于玩家和游客。取自 [CMU Graphics Lab](https://mocap.cs.cmu.edu/) 第 02 号受试者的 01、03 号片段，从 120 Hz 转为 30 Hz 并重定向至精简骨架；只保留部分关节通道。跳跃、游泳、入座和拍照姿态仍为程序动画。[数据来源及使用说明](../public/MOCAP.txt)。将两份 AMC 放入同一目录，运行 `python3 tools/bake_motion.py 目录路径` 可重建 `src/nature/motion.json`，游戏运行时不联网下载。

- `src/nature/hiker.glb` 是 1.82 米、13 关节的单网格徒步旅行者。头颈基于 [MakeHuman hm08](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj)（[CC0](https://creativecommons.org/publicdomain/zero/1.0/)），衣装、装备和骨架为本项目制作。`src/traveler.js` 加载人物并驱动骨骼；网格不是人物扫描，行走和慢跑采用上述动捕片段。可选重建：`uv run tools/build_hiker.py`，或在命令末尾提供本地 `base.obj`；只在重建且未提供文件时下载并校验源网格。

- 模型内嵌 [Poly Haven CC0](https://polyhaven.com/license) 材质：[Clay Roof Tiles 02](https://polyhaven.com/a/clay_roof_tiles_02)（Amal Kumar）、[Rustic Stone Wall](https://polyhaven.com/a/rustic_stone_wall)（Dimitrios Savva）、[Brown Planks 03](https://polyhaven.com/a/brown_planks_03) 和 [White Plaster 02](https://polyhaven.com/a/white_plaster_02)（Rob Tuytel）。使用调色与遮蔽烘焙后的底色及 OpenGL 法线贴图。

- [Poly Haven CC0](https://polyhaven.com/license)：`rocks.glb` 取自 [Rock Moss Set 01](https://polyhaven.com/a/rock_moss_set_01)（Kless Gyzen），保留三种减面后的岩石及其底色与法线贴图。地面、山岩和桥板用 [Leafy Grass](https://polyhaven.com/a/leafy_grass)、[Sparse Grass](https://polyhaven.com/a/sparse_grass)、[Rocky Trail](https://polyhaven.com/a/rocky_trail)、[Rock Face 03](https://polyhaven.com/a/rock_face_03)、[Weathered Brown Planks](https://polyhaven.com/a/weathered_brown_planks) 调色、混合及压缩生成。

- 天空使用 Poly Haven 的 Kloofendal 48d Partly Cloudy (Pure Sky)、Kloofendal Overcast (Pure Sky)、Belfast Sunset (Pure Sky) 上半球全景图。全景图作为高清体积云的远景背景，也供流畅模式单独使用。

- 树皮、松针和橡树叶来自 Daniel Greenheck 的 [EZ-Tree](https://github.com/dgreenheck/ez-tree) 1.1.0，经重新组合、绘制远景树冠和 WebP 转换。[MIT 许可](../src/nature/EZ-Tree-LICENSE.txt) 随素材保留，分发时请附带许可文件。

- `src/regions/exhibits.js` 负责区域摆放和碰撞。`src/regions/art/` 新增的外景模型来自 [Poly Haven CC0](https://polyhaven.com/license)：[荷兰帆船](https://polyhaven.com/a/dutch_ship_medium)、[岩壁 01](https://polyhaven.com/a/namaqualand_cliff_01)、[岩壁 02](https://polyhaven.com/a/namaqualand_cliff_02)、[岩面](https://polyhaven.com/a/rock_face_01)、[雕花木门](https://polyhaven.com/a/large_castle_door)、[鲸雕塑](https://polyhaven.com/a/bronze_whale_statue)、[勋章菊](https://polyhaven.com/a/flower_gazania)、[乌苏菊](https://polyhaven.com/a/flower_ursinia)、[小松树](https://polyhaven.com/a/pine_sapling_small)、[木桶](https://polyhaven.com/a/wooden_barrels_01)、[木箱](https://polyhaven.com/a/wooden_crate_01)、[消防栓](https://polyhaven.com/a/fire_hydrant)。船是停泊的景观模型，并非可驾驶的游艇。建筑主体是原创外景，不是整栋实景扫描。

- `src/regions/models/Coupe.glb` 是 [Car Concept](https://github.com/KhronosGroup/glTF-Sample-Assets/tree/main/Models/CarConcept) 的外观改编（© 2024 Darmstadt Graphics Group GmbH，Eric Chadwick，CC BY 4.0；[署名及改动说明](../public/CarConcept.txt) 随构建发布）。用 `node tools/build_coupe.js /path/to/CarConcept.glb` 从源文件重建。只保留约 2.58 万个三角形、4 个材质槽，近景车漆按实例配色；橱窗纵深由 `src/regions/windows.js` 模拟，不能进入。

- 其余 `src/regions/models/*.glb` 为 [Poly Haven CC0](https://polyhaven.com/license) 模型，已将材质压缩嵌入文件：[Fern 02](https://polyhaven.com/a/fern_02)、[Street Lamp 01](https://polyhaven.com/a/street_lamp_01)、[Wooden Lantern 01](https://polyhaven.com/a/wooden_lantern_01)、[Wooden Table 01](https://polyhaven.com/a/WoodenTable_01)、[Tree Stump 01](https://polyhaven.com/a/tree_stump_01)。

- 本轮新增的 10 组 CC0 街景资产：[户外桌椅](https://polyhaven.com/a/outdoor_table_chair_set_01)、[黄铜罐](https://polyhaven.com/a/brass_pot_01)、[陶罐](https://polyhaven.com/a/ceramic_pot)、[陶瓷花瓶](https://polyhaven.com/a/ceramic_vase_01)、[藤篮](https://polyhaven.com/a/wicker_basket_02)、[木长凳](https://polyhaven.com/a/painted_wooden_bench)、[中式扶手椅](https://polyhaven.com/a/chinese_armchair)、[茶桌](https://polyhaven.com/a/chinese_tea_table)、[茶具](https://polyhaven.com/a/tea_set_01)、[花箱](https://polyhaven.com/a/planter_box_01)。在 `region_textures.py` 之后运行 `uv run tools/street_maps.py` 可合成雪松枝叶、绘制织毯，并处理 [Asphalt 02](https://polyhaven.com/a/asphalt_02) 底色和法线。

- `public/CarConcept.txt` 保留汽车外观模型的 CC BY 4.0 归属与改动说明；其余新增交通工具为本项目程序化建模，不依赖外部模型服务。
