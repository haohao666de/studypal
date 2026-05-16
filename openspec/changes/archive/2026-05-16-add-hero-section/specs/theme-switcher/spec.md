## ADDED Requirements

### Requirement: 手动明暗切换
系统 SHALL 提供一个切换按钮，用户点击后在明亮模式与暗黑模式之间切换，状态立即生效。

#### Scenario: 点击切换为暗黑模式
- **WHEN** 当前为明亮模式，用户点击切换按钮
- **THEN** `<html>` 添加 `dark` class，页面立即切换为暗黑配色，按钮图标更新

#### Scenario: 点击切换为明亮模式
- **WHEN** 当前为暗黑模式，用户点击切换按钮
- **THEN** `<html>` 移除 `dark` class，页面立即切换为明亮配色，按钮图标更新

---

### Requirement: 偏好持久化
用户的主题选择 SHALL 通过 localStorage 持久化，刷新或重新访问后保持用户上次的选择。

#### Scenario: 刷新后恢复暗黑模式
- **WHEN** 用户在暗黑模式下刷新页面
- **THEN** 页面加载后仍为暗黑模式，无明亮模式闪烁（FOUC）

#### Scenario: localStorage 不可用时降级
- **WHEN** 浏览器禁用 localStorage（如无痕模式）
- **THEN** 系统降级为读取 `prefers-color-scheme`，不抛出异常

---

### Requirement: 系统偏好降级
首次访问（无 localStorage 记录）时，系统 SHALL 读取 `prefers-color-scheme` 作为初始主题。

#### Scenario: 系统为深色时初始化
- **WHEN** 用户首次访问且系统 `prefers-color-scheme: dark`
- **THEN** 页面初始为暗黑模式

#### Scenario: 系统为浅色时初始化
- **WHEN** 用户首次访问且系统 `prefers-color-scheme: light`
- **THEN** 页面初始为明亮模式

---

### Requirement: FOUC 防止
`<html>` 的主题 class SHALL 在 React 加载前即被注入，防止页面首次渲染时出现主题闪烁。

#### Scenario: 暗黑模式用户无闪烁
- **WHEN** localStorage 存有 `theme: dark`，页面开始加载
- **THEN** `<html class="dark">` 在首个 paint 前已设置，用户不可见明亮模式帧

#### Scenario: 脚本错误时安全降级
- **WHEN** 内联初始化脚本执行出错
- **THEN** 页面以明亮模式默认渲染，不崩溃
