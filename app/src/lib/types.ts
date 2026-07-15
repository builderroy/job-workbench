export interface ModuleDTO {
  id?: string
  type: string
  name: string
  text: string
  order: number
  ats?: number
  isCustom?: boolean
}

export interface ResumeDTO {
  id: string
  title: string
  template: string
  version: number
  modules: ModuleDTO[]
}

export interface JDDTO {
  id: string
  title: string
  company?: string
  content: string
}
