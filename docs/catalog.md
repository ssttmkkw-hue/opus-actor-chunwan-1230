# 可用资源目录（自动生成，勿手改）

由 `node tools/catalog.mjs > docs/catalog.md` 生成。

## 布景 set

### `platform_night` 冬夜小站

下雪的小镇火车站台，夜。一盏路灯、一张长椅、站牌"雾溪"。背景轨道可有列车进站（cue: train）。

- 活动范围：x -3.4..3，z -1.7..1（x 向右，z 朝观众；单位米）
- 站位标记 marks：`center`[0,-0.1]、`left`[-1.5,-0.15]、`right`[1.7,-0.2]、`far_left`[-2.8,-0.2]、`far_right`[2.8,-0.1]、`off_left`[-4.5,-0.18]、`off_right`[4.7,-0.1]、`front`[0.2,0.75]、`back`[0.3,-1.5]、`bench`[0.72,-0.44]、`bench_left`[0.2,-0.44]、`bench_right`[1.05,-0.44]、`lamp`[1.5,-0.55]、`sign`[-2.6,-1]、`edge`[0.2,0.95]、`door`[-1.25,-1.75]
- 可坐 seats：`bench`（座位点：`bench`、`bench_left`、`bench_right`）
- 台面 surfaces（put_down 的 on / 道具初始 on）：`bench`、`ground`
- 可注视的景物 looks：`sky`、`tracks`、`far_left`、`far_right`、`clock`、`train`
- 舞台提示 cues：`train`——背景轨道上一列火车自右向左进站，约 9 秒停稳，之后车门打开，暖光洒在站台上；`train_leave`——（列车停稳后）车门关闭，列车向左驶离，约 9 秒出画
- 门洞 portals（exit 的 to：走进去并淡出）：`train_door`——停稳的列车车门（上车）

### `bus_stop_rain` 雨夜公交站

初夏夜的小雨，城市小街的人行道公交站：站牌、一盏路灯、窄窄的候车亭顶棚和一张短长椅；地面湿亮有水洼。马路在背景一侧，对面是暖橙色的咖啡馆和粉色的花店。公交车从右边来（cue: bus），停稳后前门正对 door 标记；bus_leave 让它关门向左开走；rain_stop 让雨渐停。

- 活动范围：x -3.4..3.2，z -1.8..1（x 向右，z 朝观众；单位米）
- 站位标记 marks：`center`[-0.3,-0.1]、`left`[-1.6,-0.15]、`right`[1.75,0.2]、`far_left`[-2.8,-0.2]、`far_right`[2.9,-0.1]、`off_left`[-4.7,-0.2]、`off_right`[4.9,-0.1]、`front`[0,0.75]、`back`[-0.95,-1.45]、`shelter`[1,-0.52]、`shelter_left`[0.45,-0.6]、`shelter_right`[1.62,-0.5]、`bench`[1.55,-0.74]、`bench_left`[1.2,-0.74]、`bench_right`[1.9,-0.74]、`sign`[-1.3,-0.6]、`lamp`[-0.1,-1]、`curb`[-0.72,-1.72]、`door`[-1.05,-1.75]、`puddle`[-2.3,0.4]
- 可坐 seats：`bench`（座位点：`bench`、`bench_left`、`bench_right`）
- 台面 surfaces（put_down 的 on / 道具初始 on）：`bench`、`ground`
- 可注视的景物 looks：`sky`、`road_left`、`road_right`、`shop`、`cafe`、`sign`、`bus`、`lamp`、`puddle`、`far_left`、`far_right`
- 舞台提示 cues：`bus`——一辆公交车从右侧沿背景马路驶来，车头灯扫过雨丝，约 6 秒停稳，随后前门正对 door 标记打开，车内暖光洒到人行道上；`bus_leave`——公交车关门，向左驶离，约 5 秒出画（需先触发 bus，否则无效）；`rain_stop`——雨在约 6 秒内渐停，云开见月；地面仍然湿亮，檐口还在滴水
- 门洞 portals（exit 的 to：走进去并淡出）：`bus_door`——停稳的公交车前门（上车）

### `living_room` 夜里的小客厅

普通人家的小客厅，夜。左侧是入户门（从 off_left 经 door 进来），后墙一扇带窗帘的窗、挂钟和相框；中间偏右一张面向观众的两人沙发，前面是矮茶几，右边是边柜和落地灯。灯光：剧本顶层 "light": 0 表示关着灯开场（月光冷蓝 + 门缝一线暖光），{"light": 1, "dur": 0.15} 开灯。躲到沙发后面：走到 behind_sofa 再做 duck；台面有 table / cabinet / sofa。

- 活动范围：x -2.75..3.15，z -1.7..1（x 向右，z 朝观众；单位米）
- 站位标记 marks：`center`[-0.3,-0.05]、`left`[-1.35,-0.1]、`right`[1.95,0.74]、`far_left`[-2.2,0.2]、`far_right`[2.95,0.45]、`off_left`[-4,-0.4]、`off_right`[5,0.4]、`front`[0.2,0.86]、`back`[-0.35,-1.5]、`door`[-2.1,-0.4]、`window`[-0.78,-1.4]、`sofa`[1.13,-0.27]、`sofa_left`[0.77,-0.27]、`sofa_right`[1.48,-0.27]、`behind_sofa`[1,-1.45]、`around_sofa`[-0.08,-1.12]、`table`[0.38,0.34]、`table_right`[1.82,0.34]、`table_front`[1.1,0.95]、`cabinet`[2.14,-0.2]、`lamp`[2.74,-0.18]
- 可坐 seats：`sofa`（座位点：`sofa_left`、`sofa_right`）
- 台面 surfaces（put_down 的 on / 道具初始 on）：`table`、`cabinet`、`sofa`、`ground`
- 可注视的景物 looks：`window`、`door`、`clock`、`lamp`、`ceiling`、`table`、`sofa`、`behind_sofa`、`cabinet`、`moon`、`far_left`、`far_right`
- 舞台提示 cues：`door_light`——玄关灯亮：左侧门洞里亮起来，一片暖光洒进客厅地板（约 0.3 秒亮起并保持）；`door_dark`——玄关灯灭（约 0.4 秒；之后可再次 door_light）；`clock`——挂钟整点报时（默认九点，剧本 env.clockHour 可改）：分针跳到 12，响三声，钟身轻颤、两侧荡出声波纹（约 4.5 秒）
- 门洞 portals（exit 的 to：走进去并淡出）：`front_door`——入户门（出门去玄关）
- 灯光：env.lightK 即室内灯亮度：0 = 关灯（冷蓝月光从窗来，演员是带冷色轮廓的剪影但脸可读），1 = 开灯（吊灯 + 落地灯的暖黄光）。剧本顶层 "light": 0 设初值；用 {"light": 0|1, "dur": 0.15} 开关灯。

### `study_night` 深夜的旧书房

父亲留下的旧书房，雨夜。后墙左半是顶天立地的书架（壁龛里挂着父亲的画像），右半是一扇高窗（雨痕、树影、冷光把窗格投在地板上），最右是通往走廊的房门。舞台中左是一张老书桌，桌上的绿罩黄铜台灯是唯一的室内光源，桌后一把高背椅（chair），右前角一把扶手椅（armchair）。房门平时关着：有人从门进来，先触发 cue door_open（走廊冷光洒进来），再让他从 off_right enter 到 door——站在 door 的人是逆光剪影；从门离开用 exit 到 door。cue lightning 是一次闪电。light 0..1 调台灯亮度（0 = 熄灯，只剩窗光）。翻书桌上的东西站在 desk（桌后、面向观众），和他对峙的人站 desk_side。

- 活动范围：x -3.2..3.15，z -1.75..1（x 向右，z 朝观众；单位米）
- 站位标记 marks：`center`[0.4,-0.2]、`left`[-1.5,0.42]、`right`[1.3,-0.3]、`far_left`[-2.7,-0.25]、`far_right`[2.45,-0.45]、`off_left`[-5.4,0.3]、`off_right`[3,-3.3]、`front`[0.2,0.8]、`back`[0.35,-1.5]、`desk`[-1.1,-1]、`desk_front`[-0.95,0.3]、`desk_side`[0.12,-0.62]、`chair`[-1.6,-0.99]、`door`[2.72,-1.72]、`window`[1.2,-1.55]、`shelf`[-2.75,-1.55]、`armchair`[2.99,1.34]、`rug`[0.6,0.35]
- 可坐 seats：`chair`（座位点：`chair`）；`armchair`（座位点：`armchair`）
- 台面 surfaces（put_down 的 on / 道具初始 on）：`desk`、`shelf`、`ground`
- 可注视的景物 looks：`window`、`door`、`lamp`、`shelf`、`desk`、`ceiling`、`portrait`、`chair`、`armchair`、`floor`、`hall`
- 舞台提示 cues：`lightning`——一次闪电：约 0.15 秒强冷光从窗外照亮全屋，随后 0.4 秒余辉；地板上的窗格影子瞬间变硬；`door_open`——房门（右后）向走廊里打开：约 0.4 秒内走廊的冷光洒进来并一直保持，地板上多一道斜长的光；未触发时门关着、门口很暗
- 门洞 portals（exit 的 to：走进去并淡出）：`door`——房门（走出书房，进走廊）

### `spring_home` 除夕夜的客厅

过年的小客厅，除夕夜，灯亮着。和 living_room 是同一间屋子（同样的家具、站位和灯光规则），布置成过年的样子：大福字、窗花、灯笼、彩旗、对联、果盘。左侧入户门（从 off_left 经 door 进来），右侧是里屋和厨房（从 off_right 进来）。窗外可以放烟花（cue: fireworks，触发后一直放到结束）。站人最宽敞的是沙发左边的空地（x -2.4..0.3），四个人排开没问题；茶几和沙发在右半边。

- 活动范围：x -2.75..3.15，z -1.7..1（x 向右，z 朝观众；单位米）
- 站位标记 marks：`center`[-0.3,-0.05]、`left`[-1.35,-0.1]、`right`[1.95,0.74]、`far_left`[-2.2,0.2]、`far_right`[2.95,0.45]、`off_left`[-4,-0.4]、`off_right`[5.7,0.4]、`front`[0.2,0.86]、`back`[-0.35,-1.5]、`door`[-2.1,-0.4]、`window`[-0.78,-1.4]、`sofa`[1.13,-0.27]、`sofa_left`[0.77,-0.27]、`sofa_right`[1.48,-0.27]、`behind_sofa`[1,-1.45]、`around_sofa`[-0.08,-1.12]、`table`[0.38,0.34]、`table_right`[1.82,0.34]、`table_front`[1.1,0.95]、`cabinet`[2.14,-0.2]、`lamp`[2.74,-0.18]
- 可坐 seats：`sofa`（座位点：`sofa_left`、`sofa_right`）
- 台面 surfaces（put_down 的 on / 道具初始 on）：`table`、`cabinet`、`sofa`、`ground`
- 可注视的景物 looks：`window`、`door`、`clock`、`lamp`、`ceiling`、`table`、`sofa`、`behind_sofa`、`cabinet`、`moon`、`far_left`、`far_right`、`fu`、`fireworks`
- 舞台提示 cues：`door_light`——玄关灯亮：左侧门洞里亮起来，一片暖光洒进客厅地板（约 0.3 秒亮起并保持）；`door_dark`——玄关灯灭（约 0.4 秒；之后可再次 door_light）；`clock`——挂钟整点报时（默认九点，剧本 env.clockHour 可改）：分针跳到 12，响三声，钟身轻颤、两侧荡出声波纹（约 4.5 秒）；`fireworks`——窗外放烟花（一朵接一朵，直到演出结束）
- 门洞 portals（exit 的 to：走进去并淡出）：`front_door`——入户门（出门去玄关）
- 灯光：env.lightK 即室内灯亮度：0 = 关灯（冷蓝月光从窗来，演员是带冷色轮廓的剪影但脸可读），1 = 开灯（吊灯 + 落地灯的暖黄光）。剧本顶层 "light": 0 设初值；用 {"light": 0|1, "dur": 0.15} 开关灯。

### `spring_platform` 过年的冬夜小站

下雪的小镇火车站台，年三十的夜。和 platform_night 是同一个车站（同样的站位、长椅和列车规则），挂着“欢迎回家过年”的红横幅和灯笼。下车出站的人从 off_right 进来，镇上来接站的人从 off_left 进来。站牌“雾溪”在左后方。

- 活动范围：x -3.4..3，z -1.7..1（x 向右，z 朝观众；单位米）
- 站位标记 marks：`center`[0,-0.1]、`left`[-1.5,-0.15]、`right`[1.7,-0.2]、`far_left`[-2.8,-0.2]、`far_right`[2.8,-0.1]、`off_left`[-4.5,-0.18]、`off_right`[4.7,-0.1]、`front`[0.2,0.75]、`back`[0.3,-1.5]、`bench`[0.72,-0.44]、`bench_left`[0.2,-0.44]、`bench_right`[1.05,-0.44]、`lamp`[1.5,-0.55]、`sign`[-2.6,-1]、`edge`[0.2,0.95]、`door`[-1.25,-1.75]
- 可坐 seats：`bench`（座位点：`bench`、`bench_left`、`bench_right`）
- 台面 surfaces（put_down 的 on / 道具初始 on）：`bench`、`ground`
- 可注视的景物 looks：`sky`、`tracks`、`far_left`、`far_right`、`clock`、`train`、`banner`、`fireworks`、`sign`
- 舞台提示 cues：`train`——背景轨道上一列火车自右向左进站，约 9 秒停稳，之后车门打开，暖光洒在站台上；`train_leave`——（列车停稳后）车门关闭，列车向左驶离，约 9 秒出画；`fireworks`——远处镇子上空放烟花（一朵接一朵，直到演出结束）
- 门洞 portals（exit 的 to：走进去并淡出）：`train_door`——停稳的列车车门（上车）

### `spring_table` 年夜饭的圆桌

除夕夜，还是那间过年的客厅，中间摆着一张带转盘的大圆桌，五个座位朝观众围成半圈：从画左到画右 seat1（左侧，适合孩子）、seat2、seat3（正中主位）、seat4、seat5（右侧）。厨房在右（off_right），入户门在左（off_left）。上菜的人站在 serve_right / serve_left。转盘会转、鱼头会指着人：spin / pick / toast 只在这个布景里能用（格式文档 5.8 节）。窗外能放烟花（cue: fireworks）。

- 活动范围：x -2.75..3.15，z -1.7..1（x 向右，z 朝观众；单位米）
- 站位标记 marks：`center`[-0.9,0.3]、`left`[-1.6,0.1]、`right`[2.95,0.55]、`far_left`[-2.3,0.2]、`far_right`[3.05,0.5]、`off_left`[-4,-0.4]、`off_right`[5.7,0.4]、`front`[0.2,0.95]、`back`[1,-1.4]、`door`[-2.1,-0.4]、`window`[-0.78,-1.4]、`serve_right`[2.62,-0.5]、`serve_left`[-0.7,-0.5]、`behind_table`[1,-1.35]、`seat1`[-0.27,0.1]、`seat2`[0.36,-0.66]、`seat3`[1,-0.76]、`seat4`[1.64,-0.66]、`seat5`[2.27,0.1]
- 可坐 seats：`seat1`（座位点：`seat1`）；`seat2`（座位点：`seat2`）；`seat3`（座位点：`seat3`）；`seat4`（座位点：`seat4`）；`seat5`（座位点：`seat5`）
- 台面 surfaces（put_down 的 on / 道具初始 on）：`turntable`、`table`、`ground`
- 可注视的景物 looks：`window`、`door`、`clock`、`lamp`、`ceiling`、`table`、`moon`、`far_left`、`far_right`、`fu`、`fireworks`
- 舞台提示 cues：`door_light`——玄关灯亮：左侧门洞里亮起来，一片暖光洒进客厅地板（约 0.3 秒亮起并保持）；`door_dark`——玄关灯灭（约 0.4 秒；之后可再次 door_light）；`clock`——挂钟整点报时（默认九点，剧本 env.clockHour 可改）：分针跳到 12，响三声，钟身轻颤、两侧荡出声波纹（约 4.5 秒）；`fireworks`——窗外放烟花（一朵接一朵，直到演出结束）
- 门洞 portals（exit 的 to：走进去并淡出）：`front_door`——入户门（出门去玄关）
- 灯光：env.lightK 即室内灯亮度：0 = 关灯（冷蓝月光从窗来，演员是带冷色轮廓的剪影但脸可读），1 = 开灯（吊灯 + 落地灯的暖黄光）。剧本顶层 "light": 0 设初值；用 {"light": 0|1, "dur": 0.15} 开关灯。

### `photo_studio` 老照相馆

开了三十年的老照相馆，除夕下午。中间是一整面背景布（一开始是红底“阖家欢乐”，可以换成大海、长城、月亮），背景布前面两把椅子（chair_left、chair_right）；右前方是三脚架相机，摄影师站在它右边（camera_side）。客人从左边的门进来（off_left）。照全家福时：老人坐椅子，别人站在 stand_left、stand_mid、stand_right。镜头 "lens" = 从相机里看。

- 活动范围：x -2.8..3.05，z -1.7..1（x 向右，z 朝观众；单位米）
- 站位标记 marks：`center`[-0.1,0.1]、`left`[-1.5,0.15]、`right`[1.2,0.2]、`far_left`[-2.4,0.2]、`far_right`[2.9,0.5]、`off_left`[-4.6,0.2]、`off_right`[5.4,0.5]、`front`[-0.1,0.8]、`back`[-0.1,-1.5]、`camera_side`[2.72,0.66]、`stand_left`[-1.4,-0.5]、`stand_mid`[-0.1,-1.18]、`stand_right`[1.2,-0.5]、`chair_left`[-0.6,-0.42]、`chair_right`[0.4,-0.42]、`by_door`[-2.55,-0.2]
- 可坐 seats：`chairs`（座位点：`chair_left`、`chair_right`）
- 台面 surfaces（put_down 的 on / 道具初始 on）：`ground`
- 可注视的景物 looks：`camera`、`chair_left`、`chair_right`、`backdrop`、`photos`、`door`、`far_left`、`far_right`
- 舞台提示 cues：`bg_sea`——背景布换成大海椰树（从上面放下来，约半秒）；`bg_wall`——背景布换成长城；`bg_moon`——背景布换成月亮上

### `spring_dough` 包饺子的案板

除夕下午，还是年夜饭那间屋子那张大圆桌，铺上了面板：四个座位从画左到画右 seat1、seat2、seat3、seat4，每人面前一块地方干活——act work（do: wrap 包 / roll 擀）只在这个布景里能用。中间是馅盆和面团。cue gather：各人把饺子推到中间的盖帘（道具 tray，放在 plate 上）里，面板撤走，摆上碗筷；之后厨房（off_right）端来的一大盘饺子放在 plate 上，pick / bite 从 plate 或自己碗里夹。硬币一类的小东西放 by_seat1..4。

- 活动范围：x -2.75..3.15，z -1.7..1（x 向右，z 朝观众；单位米）
- 站位标记 marks：`center`[-0.9,0.3]、`left`[-1.6,0.1]、`right`[2.95,0.55]、`far_left`[-2.3,0.2]、`far_right`[3.05,0.5]、`off_left`[-4,-0.4]、`off_right`[5.7,0.4]、`front`[0.2,0.95]、`back`[1,-1.4]、`door`[-2.1,-0.4]、`window`[-0.78,-1.4]、`serve_right`[2.62,-0.5]、`serve_left`[-0.7,-0.5]、`behind_table`[1,-1.35]、`seat1`[-0.27,0.1]、`seat2`[0.55,-0.71]、`seat3`[1.45,-0.71]、`seat4`[2.27,0.1]
- 可坐 seats：`seat1`（座位点：`seat1`）；`seat2`（座位点：`seat2`）；`seat3`（座位点：`seat3`）；`seat4`（座位点：`seat4`）
- 台面 surfaces（put_down 的 on / 道具初始 on）：`plate`、`table`、`by_seat1`、`by_seat2`、`by_seat3`、`by_seat4`、`ground`
- 可注视的景物 looks：`window`、`door`、`clock`、`lamp`、`ceiling`、`table`、`moon`、`far_left`、`far_right`、`fu`、`fireworks`、`plate`
- 舞台提示 cues：`door_light`——玄关灯亮：左侧门洞里亮起来，一片暖光洒进客厅地板（约 0.3 秒亮起并保持）；`door_dark`——玄关灯灭（约 0.4 秒；之后可再次 door_light）；`clock`——挂钟整点报时（默认九点，剧本 env.clockHour 可改）：分针跳到 12，响三声，钟身轻颤、两侧荡出声波纹（约 4.5 秒）；`fireworks`——窗外放烟花（一朵接一朵，直到演出结束）；`gather`——各人把包好的饺子推到中间，面板撤走，摆上碗筷（约一秒）
- 门洞 portals（exit 的 to：走进去并淡出）：`front_door`——入户门（出门去玄关）
- 灯光：env.lightK 即室内灯亮度：0 = 关灯（冷蓝月光从窗来，演员是带冷色轮廓的剪影但脸可读），1 = 开灯（吊灯 + 落地灯的暖黄光）。剧本顶层 "light": 0 设初值；用 {"light": 0|1, "dur": 0.15} 开关灯。

### `gala_stage` 社区春晚的舞台

社区礼堂的舞台，除夕夜。开场时大幕合着、灯是暗的，演员站在幕前候场（左边 off_left 是化妆间，右边 off_right 是导播台和台口），头顶一块倒计时牌写着离零点还有多久（cue c8 / c3 / c1 / c30 / c10 换数字）。cue curtain 拉开大幕（约 2.2 秒），露出大屏，这时把灯调到 1。cue count 是最后十秒：数字一秒一个，正好和 say 的 count:1 对上，走到 0 时大屏放烟花。剧本写 "env": { "open": 1 } 则幕一直开着（报幕用）。道具箱 crate 可以坐。

- 活动范围：x -2.9..2.9，z -1.4..1（x 向右，z 朝观众；单位米）
- 站位标记 marks：`center`[0,0.2]、`left`[-1.4,0.2]、`right`[1.4,0.2]、`far_left`[-2.5,0.2]、`far_right`[2.5,0.2]、`off_left`[-4.8,0.1]、`off_right`[4.8,0.1]、`front`[0,0.8]、`back`[0,-1.2]、`line1`[-1.65,0.3]、`line2`[-0.75,0.3]、`line3`[0.15,0.3]、`line4`[1.05,0.3]、`monitor`[2.35,0.35]、`crate`[-2.45,-0.62]
- 可坐 seats：`crate`（座位点：`crate`）
- 台面 surfaces（put_down 的 on / 道具初始 on）：`ground`、`crate`
- 可注视的景物 looks：`clock`、`curtain`、`screen`、`stage`、`door`、`far_left`、`far_right`
- 舞台提示 cues：`curtain`——大幕向两边拉开（约 2.2 秒）；`c8`——倒计时牌：08:00；`c3`——倒计时牌：03:00；`c1`——倒计时牌：01:00；`c30`——倒计时牌：00:30；`c10`——倒计时牌：00:10；`count`——最后十秒：10 → 0，一秒一个，然后满屏烟花

## 角色造型 look

- `xiaoman` 小满：二十岁上下的女孩：米色大衣、红围巾、短发
- `laozhou` 老周：六十岁上下的父亲：橄榄绿棉衣、鸭舌帽、灰胡子
- `ashu` 阿树：二十二岁的腼腆男生：高高瘦瘦、圆框眼镜、乱蓬蓬的短发、藏青连帽外套配卡其裤
- `xiaohe` 小禾：二十二岁的女孩：栗色长发披肩、薄荷绿开衫配粉色长裙，温柔爱笑
- `daliu` 大刘：四十岁的胖大叔：圆肚子、发际线靠后、蓝白条纹家居服配拖鞋，乐呵呵的
- `amei` 阿梅：四十岁的利落阿姨：烫卷的短发、细挑的眉、墨绿开衫卷着袖子、系珊瑚红围裙
- `alan` 阿岚：三十岁的干练姐姐：黑发束成一束搭在左肩前、深青灰长风衣系腰带、浅色高领，冷静利落
- `xiaobei` 小北：二十七岁的弟弟：头发乱、有胡茬、牛仔外套敞着怀、里面铁锈红T恤，吊儿郎当
- `nainai` 奶奶：七十多岁的小个子奶奶：银白发髻、枣红棉袄、肩上披着灰紫色披肩，慈祥
- `dou` 豆豆：八岁的小男孩：锅盖头、大眼睛、明黄色连帽外套、蓝短裤、红靴子，蹦蹦跳跳

## 道具 type

`envelope`信封、`ticket`车票、`lid`锅盖、`potful`锅、`redpack`红包、`coin`硬币、`button`扣子、`tray`盖帘、`dove`鸽子、`gong`铜锣、`mallet`锣槌、`cuecard`手卡、`dumplings`饺子、`fish`红烧鱼、`letter`信纸、`photo`照片、`suitcase`行李箱、`umbrella`伞、`flower`花、`gift`礼物盒、`cup`杯子、`phone`手机、`book`书、`placard`接站牌、`key`钥匙、`cake`蛋糕、`bag`包、`lantern`灯笼、`casket`木盒（容器，可 open / 从里面 take_out）、`rolling_pin`擀面杖、`box`纸箱

## 动作 act

`wait`、`look`、`avoid`、`feel`、`say`、`walk`、`enter`、`exit`、`step`、`turn`、`sit`、`stand`、`gesture`、`hide`、`pocket`、`take_out`、`show`、`offer`、`take`、`give`、`put_down`、`pick_up`、`inspect`、`open`、`close`、`hold_over`、`drop`、`touch`、`press`、`robot`、`tear`、`sweat`、`release`、`hug`、`spin`、`pick`、`toast`、`signal`、`mouth`、`mime`、`guess`、`sleep`、`wake`、`peep`、`bring`、`fumble`、`spread`、`work`、`tuck`、`bite`、`fly`、`gong`

## 手势 gesture.name

`nod`、`shake`、`tilt`、`sigh`、`deep_breath`、`shrug`、`bow`、`wave`、`point`、`point_self`、`rub_hands`、`breathe_on_hands`、`scratch_head`、`hand_on_chest`、`cover_mouth`、`wipe_eye`、`facepalm`、`think`、`clench`、`shiver`、`laugh`、`chuckle`、`startle`、`lean_in`、`lean_back`、`peek`、`look_around`、`check_watch`、`cross_arms`、`hands_on_hips`、`hands_behind`、`hands_in_pockets`、`relax`、`hang_head`、`straighten`、`slump`、`puff_chest`、`clap`、`jump`、`cheer`、`stomp`、`beckon`、`stop_hand`、`hide_face`、`clutch`、`hug_self`、`fidget`、`crouch`、`rise`、`yawn`、`stretch`、`drink`、`eat`、`sneeze`、`raise`、`lower`、`swing`、`cover_head`、`duck`、`peek_over`、`pop_up`、`demand`、`listen`、`cup_fist`、`double_take`、`slow_burn`、`deadpan`、`weak_knees`、`chest_thump`、`open_pocket`、`big_take`、`hold_laugh`、`gulp`、`eye_roll`、`smile_drop`、`clear_throat`、`mic_up`、`cover_top`、`count_fingers`、`rub_belly`、`smooth_apron`、`hand_on_hip_beat`、`hands_folded`、`nod_slow`、`bounce`、`swing_arms`、`tuck_hair`、`push_glasses`、`freeze`、`tremble`、`suck_belly`、`belly_pop`、`smile_hold`、`smile_off`、`almost`、`press_ear`

## 情绪 emo

`calm`、`wait`、`happy`、`warm`、`sad`、`worry`、`guilty`、`tense`、`angry`、`surprise`、`curious`、`suspicious`、`realize`、`hurt`、`moved`、`resigned`、`fear`、`nervous`、`shy`、`embarrassed`、`proud`、`smug`、`playful`、`bored`、`tired`、`determined`、`stern`、`confused`、`disgust`、`relief`、`love`、`cold`、`pleading`

