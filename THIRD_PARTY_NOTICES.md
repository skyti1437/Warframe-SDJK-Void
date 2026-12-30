# 来源及许可

插件代码遵循 GPL-3.0，全文见 LICENSE。此项目是非商业粉丝项目，与 Digital Extremes、Warframe.market 无隶属关系，未获其授权或背书。

- 设计和数据基于 [Warframe-SDJK-Bot v1.4.7](https://github.com/skyti1437/Warframe-SDJK-Bot/tree/59d67f4f4f458c6bab5b7bea6b45e4df5643b909) 的遗物反查、刷取规划和数据表。项目代码为 GPL-3.0。2026-12-14 重新整理了名称、别名、奖励槽、节点和掉落地点子集，新增预算规划、聊天与视图实现。未包含独立伤害引擎的 AGPL 代码、二进制或样本。
- 游戏、商标、游戏内名称及译文归 Digital Extremes 所有。数据源有 [官方掉落表](https://www.warframe.com/droptables)、DE Public Export、[warframe-public-export-plus](https://github.com/calamity-inc/warframe-public-export-plus)、[warframe-items](https://github.com/WFCD/warframe-items) 和 [warframe-drop-data](https://github.com/WFCD/warframe-drop-data/tree/470842072676eb07f817a6b46091252268b03a2a)。各自权利与原许可继续适用。
- `core/collection_data.json` 使用 [WFCD/warframe-items](https://github.com/WFCD/warframe-items/tree/fb450c77c528ad3d5530ab389a05fb0292f6f169/data/json) 的可精通标记、分类、公开物品名和 ID，以及 [Public Export Plus 配方](https://github.com/calamity-inc/warframe-public-export-plus/blob/770729f942d238a431d9e75df816730dfaf30c1c/ExportRecipes.json) 的部件需求。下方 MIT 声明包含 Kaptard 和 Calamity, Inc. 的著作权声明。数字与名称归原权利方，未打包原始数据集。
- 双向掉落沿用上游精简表。`core/drop_weights.json` 记录从 WFCD 的[同版本任务奖励](https://github.com/WFCD/warframe-drop-data/blob/470842072676eb07f817a6b46091252268b03a2a/data/missionRewards.json)整理的奖励池校验值和重复槽位。集团兑换参考[同版本集团目录](https://github.com/WFCD/warframe-drop-data/blob/470842072676eb07f817a6b46091252268b03a2a/data/syndicates.json)。查询不在后台抓取源站。
- 星图材料关联依据 [WARFRAME Wiki 的星图资料](https://wiki.warframe.com/w/Planet)、[区域资源机制](https://wiki.warframe.com/w/Region_Resource)与 [Warframe Analytics](https://warframe-analytics.com/resources) 交叉确认。仅登记区域与材料的对应事实，使用本地译名，不复用外部文案、图片与概率。
- 噩梦档位、任务周期依据[噩梦模式](https://wiki.warframe.com/w/Nightmare_Mode)、[重置](https://wiki.warframe.com/w/Reset)、[突击](https://wiki.warframe.com/w/Sortie)和[官方服务器时间](https://support.warframe.com/hc/en-us/articles/38798846779277-Warframe-Server-Time)核对，只使用规则事实，说明与实现由本项目编写。
- 精炼概率按[官方掉落表](https://www.warframe.com/droptables)和 [WARFRAME Wiki 的 Void Relic 词条](https://wiki.warframe.com/w/Void_Relic)交叉核对。仅使用数值事实，自行推导概率，无转载图文。
- 随包提供 [Noto Sans CJK SC](https://github.com/notofonts/noto-cjk) 常规字重子集，版权及 SIL Open Font License 见 core/data/fonts/OFL.txt。完整字库与其他字重来自可选字体资源包。
- 市场商品标识与接口参考 [Warframe.market](https://docs.warframe.market/docs/rules/overview/)。不分发订单、用户资料或市场镜像。
- 可选的 [Riven.Market 挂单页](https://riven.market/list/PC/Rubico)适配默认关闭。无隶属或背书关系。未分发站点代码、挂单、账号、页面或图像。参阅[帮助](https://riven.market/help)、[法律说明](https://riven.market/legal)与[隐私说明](https://riven.market/privacy)。

## 掉落名称

`core/drop_locales.json` 使用 [PC 45.0.3 游戏语言文件的三语快照](https://github.com/calamity-inc/warframe-languages-bin-data/tree/9c1385c2a715c4a3f090284f054aad338300237f)中的名称、短词和蓝图格式。组合标题中的轮次、难度与数量为插件排版。同名来源按 [WFCD 敌人掉落表](https://github.com/WFCD/warframe-drop-data/blob/470842072676eb07f817a6b46091252268b03a2a/data/enemyModTables.json)及[蓝图表](https://github.com/WFCD/warframe-drop-data/blob/470842072676eb07f817a6b46091252268b03a2a/data/enemyBlueprintTables.json)核对。未包含完整语言文件、原始敌人表或玩家记录。迷尘丰益的两家集团等级按 [Public Export Plus 的集团表](https://github.com/calamity-inc/warframe-public-export-plus/blob/770729f942d238a431d9e75df816730dfaf30c1c/ExportSyndicates.json)与 [WARFRAME Wiki 的获取条件](https://wiki.warframe.com/w/Spellbound_Harvest)核对。仅在索引中修正这一条兑换归属，不改动掉落原表。

## 配装目录名称

`core/studio_names.json` 仅含 45 个资源标识和对应的英文、简中、繁中短名称。依据[公开引擎 45.0.2 数据](https://github.com/skyti1437/warframe-damage-engine/tree/41d1679aba34c25602828e2a5b5065856b03f129/data/export/45.0.2)的资源路径，27 条用 `nameTag` 与[游戏 45.0.3 语言文件](https://github.com/calamity-inc/warframe-languages-bin-data/tree/9c1385c2a715c4a3f090284f054aad338300237f)核对，另 18 条用 `uniqueName` 与[游戏公开导出](https://github.com/calamity-inc/warframe-public-export/tree/c05fe909b2b4f43632027862bdd24b1c7eefa0e9)的同一资源核对。游戏文本归 Digital Extremes 所有。未随表分发计算代码、人物档案或完整语言包。

## MOD 资料

「优势距离」「异变弹匣」「战斗装填」「卓越者优势」的文本使用客户端 [Upgrades 模板](https://github.com/calamity-inc/warframe-languages-bin-data/blob/d9502881184125aa8b5990af1ed76f4639918572/zh.json#L141634-L141640) 与[已核对的 45.0.2 数据](https://github.com/skyti1437/warframe-damage-engine/tree/41d1679aba34c25602828e2a5b5065856b03f129/data/export/45.0.2) 中的等级参数。「巨林冲击」和「低温反应堆」的说明分别取自同一客户端的 Items 与 Pets 词条。

`core/studio_effects.json` 取自 [DE Public Export 45.0.4](https://github.com/calamity-inc/warframe-public-export/tree/e40eae436f192d339cbdfbf12c25f6d1e5553ba4) 的简中、繁中和英文 `ExportUpgrades`。仅保留与试算目录核对过的逐级说明和架势文字。紫卡标签核对了 [45.0.4 客户端语言资源](https://github.com/calamity-inc/warframe-languages-bin-data/tree/d9502881184125aa8b5990af1ed76f4639918572)。游戏文本归 Digital Extremes 所有。

`core/mod_search.json` 由 [DE Public Export 45.0.3 的三语快照](https://github.com/calamity-inc/warframe-public-export/tree/c05fe909b2b4f43632027862bdd24b1c7eefa0e9) 离线整理，包含公开 MOD 的名称、适用类型和满级词条。游戏文本归 Digital Extremes 所有，沿用本项目的非商业粉丝用途。任务和赋能译名另参照 [45.0.3 语言资源变动](https://github.com/calamity-inc/warframe-languages-bin-data/commit/9c1385c2a715c4a3f090284f054aad338300237f)。核对 [Intensify](https://wiki.warframe.com/w/Intensify)、[Umbral Intensify](https://wiki.warframe.com/w/Umbral_Intensify) 和 [Flawed Mods](https://wiki.warframe.com/w/Flawed_Mods) 时使用 WARFRAME Wiki 的变体、套装数值和获取地点等事实。说明文字由项目自行编写，未收录 Wiki 正文或插图。虚空版仅附整理后的检索数据，无完整导出文件和客户端安装内容。

## MIT 声明

MIT License

Copyright (c) 2017 Christopher Kaster
Copyright (c) 2017 Kaptard
Copyright (c) 2024-2026 Calamity, Inc.
Copyright (c) 2026 AMelonInsideLemon

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## 虚空版插件图标

根目录的 `logo.png` 以本项目星图中的月球模型为参考，保留金环和岩层间的虚空裂隙。图标由 SDJK 为虚空版制作，属于非官方粉丝创作。Warframe 的游戏设定及相关素材归 Digital Extremes 所有。

## Warframe 菜单图标

© Digital Extremes Ltd. 2026-12-14 从 [Warframe Fan Kit](https://www.dropbox.com/scl/fo/el9i8ltoms44id3wt3swv/h?dl=0&rlkey=3ehhk98vupze6if64gl3lia08) 的 [Images / Menu Categories](https://www.dropbox.com/scl/fo/el9i8ltoms44id3wt3swv/h/Images/Menu%20Categories?rlkey=3ehhk98vupze6if64gl3lia08&dl=0) 单独选取 21 个非品牌菜单图标。可从[官网的创作者资源页](https://www.warframe.com/en/community/creators)查找素材包。参见 [Warframe Content Policy](https://www.warframe.com/en/contentpolicy)。

这些 PNG 用于非商业 Warframe 粉丝信息卡，原权利归 Digital Extremes，单独适用其素材政策。代码的 GPL 许可不授予对游戏素材的额外权利。没有使用 Digital Extremes 或 Warframe 品牌标识。插件名称和自行绘制的导航图标用来区分虚空版与正式版。项目与 Digital Extremes 没有隶属关系，未获官方背书。

- 菜单素材位于 `presentation/builtin/shared/menu/`。原始 PNG 保持不变，SHA-256 见资源清单。绘制时仅取透明度通道、按比例缩放并按主题着色。卡片文字独立显示，素材缺失时仍可读。
- 纪元按 Lith、Meso、Neo、Axi、Requiem 对应图标。全能等无对应素材的纪元显示通用遗物图形。行情、紫卡、指令等按功能选用菜单图形。
- 上游自带极性图标继续保留。原版 README 提及的 `LotusEmblemIcon` 未用作虚空版标识。独立远征包不含本目录素材。

## 虚空排版

本排版沿用 21 个 Warframe Fan Kit 菜单图标，另从同一素材包选取 12 个非品牌菜单图标。额外图标的原始 PNG 位于 `presentation/builtin/shared/void_icons/`。图形 © Digital Extremes Ltd. 仅用于非商业粉丝信息展示，适用相同的[素材政策](https://www.warframe.com/en/contentpolicy)。基于原始透明通道调整可见边界、比例和着色。页眉细线由本项目绘制。既有星图与经典排版不变。

## 分色排版

派系图标选自同一份 Warframe Fan Kit 的菜单图形。Corpus、Grineer、Orokin 与 Infested 的四个 PNG 和校验值位于 `presentation/builtin/shared/factions/`。图形 © Digital Extremes Ltd. 仅用于非商业粉丝信息卡，按原比例缩放并配合完整名称展示。其余派系以名称为准。
