## ADDED Requirements

### Requirement: 顶部条用户身份展示
Dashboard 主区顶部条 SHALL 展示当前登录用户的身份信息（邮箱与头像），并提供登出入口。本变更前的占位文案（如"概览"）SHALL 被替换为用户邮箱或基于 user 数据的标题。

#### Scenario: 已登录用户首屏渲染
- **GIVEN** 用户已登录且 `GET /api/me` 返回了 user 对象
- **WHEN** Dashboard 顶部条渲染
- **THEN** SHALL 显示用户邮箱（或邮箱本地部分）
- **AND** SHALL 显示头像（avatar_url 存在时为图片，否则为邮箱首字母 fallback）
- **AND** SHALL 包含可点击的"登出"控件

#### Scenario: 用户数据加载中
- **GIVEN** AuthContext 处于 loading 状态
- **WHEN** Dashboard 顶部条渲染
- **THEN** SHALL 显示加载占位（骨架屏或灰色块）
- **AND** SHALL NOT 显示空字符串导致的布局抖动

#### Scenario: 触发登出
- **WHEN** 用户点击顶部条登出控件
- **THEN** 应用 SHALL 清空本地 token
- **AND** URL SHALL 跳转到 `/login`

---

### Requirement: 侧边栏用户区
侧边栏底部 SHALL 包含一个用户区，展示当前登录用户的最简身份摘要（如邮箱），并保留独立的登出链接。该区域 SHALL NOT 影响原有菜单项的展示。

#### Scenario: 用户区渲染
- **GIVEN** 用户已登录
- **WHEN** 侧边栏渲染
- **THEN** SHALL 在底部显示用户邮箱或邮箱缩写
- **AND** SHALL 保留原有 ≥ 4 个菜单项不变

#### Scenario: 用户未加载完成
- **GIVEN** AuthContext.loading 为 true
- **WHEN** 侧边栏渲染
- **THEN** 用户区 SHALL 显示占位
- **AND** 菜单项 SHALL 正常渲染（不依赖用户态）
