# 布局与连线

1. 按用户阅读方向先放入口和核心结论，再排依据和下一步。并列方案对齐标题和比较维度；流程沿一个方向展开。只为有内容的区块留空间。
2. 取目录尺寸或已有元素的实际宽高。同行下一块放在前一块右边界加间距处；换行从上一行最下边界加间距开始。长文、图例和图片按内容留高，图片保持比例。续改先找空位，保留手排和锁定区域。
3. 区域框用于划区。需要整体移动时用 `core/frame` 的 `props.membership:"explicit"`，成员的 `parentId` 指向该框。位置重叠不等于成员关系。保留文档子块、导图分支的业务父级。焦点设在首要内容。
4. 只连有含义的关系。例：新图中从证据指向结论，边为 `{from:{entityId:"evidence",port:"right"},to:{entityId:"claim",port:"left"},props:{style:"orthogonal",arrowEnd:true}}`。按实际方向选端口，避开穿过无关节点的路线。
5. 按矩形边界检查同层非容器节点是否意外相交，核对起终点、父级和坐标。分组容纳成员和有意叠放单独判断。几何核对不能证明文字没有裁切。

## 在已有画布增改

- 移动、调尺寸或顺序：`{op:"entity.place",id,patch:{x,y,w,h,z,parentId,rank}}`，仅填变化字段。
- 新增：`{op:"entity.create",value}` 使用完整实体。填唯一持久 ID、spaceId、type、schemaVersion、parentId、rank、x/y/w/h/z、locked、props、plugin 和 contentRev:1。plugin 取目录的 id、version、digest。
- 连线：`edge.put` 的 value 包含 id、spaceId、type、from、to、props。笔迹 `stroke.add` 在 entityId 为 null 时用画布坐标，绑定实体时用实体局部坐标。
