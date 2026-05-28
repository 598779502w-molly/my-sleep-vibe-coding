# my sleep 医疗大模型评测工作台

这是基于当前 `patient_inputs`、`unified_generation_prompt`、`answer_GPT`、`rubrics`、`metrics` 和 GPT 评分结果搭建的静态交互 Demo。

## 文件

- `index.html`：页面入口
- `styles.css`：页面样式
- `app.js`：交互逻辑
- `data.js`：由现有评测数据打包生成的数据文件

## 功能

- 按 case ID、场景类型、关键词筛选 30 个失眠评测 case
- 查看患者输入、可穿戴设备数据和统一 Prompt 摘要
- 查看 GPT 生成回答的四段式结构
- 对照 rubric 查看必须识别、必须追问、必须建议和一票否决项
- 查看各 metric 分数、总分、合格标签、bad case 与优化建议
- 预留 Qwen / DeepSeek 模型切换位置，后续导入对应回答和评分后可扩展

## 打开方式
点击以下链接即可打开
https://598779502w-molly.github.io/my-sleep-vibe-coding/

示例：

```bash
cd /Users/wmy/Documents/Codex/2026-05-15/1-2-3-4-1-2/extracted_case_materials_20260528/interactive_frontend_demo_20260528
python3 -m http.server 8766 --bind 127.0.0.1
```

然后访问：

```text
http://127.0.0.1:8766
```

当前 Codex 沙盒环境禁止绑定本地端口，因此这里没有启动预览服务。
