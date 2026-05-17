// Deprecated — not referenced by App; cleanup tracked in a follow-up change.
export type Project = {
  slug: string
  name: string
  description: string
  github: string
}

export const projects: Project[] = [
  {
    slug: 'project-1',
    name: '项目占位 一',
    description: '占位简介。一两句话客观描述项目做什么、解决了什么问题。后续替换为真实内容。',
    github: 'https://github.com/',
  },
  {
    slug: 'project-2',
    name: '项目占位 二',
    description: '占位简介。这一行稍长一些，用来在视觉验收时测试 line-clamp-2 在两行时的截断表现。',
    github: 'https://github.com/',
  },
  {
    slug: 'project-3',
    name: '项目占位 三',
    description: '占位简介，仅单句。',
    github: 'https://github.com/',
  },
  {
    slug: 'project-4',
    name: '项目占位 四',
    description: '占位简介。客观陈述这个项目是什么——它能做什么、为什么有趣、用了什么技术。',
    github: 'https://github.com/',
  },
]
