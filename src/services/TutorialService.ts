import axios from 'axios'
import type { AdminTutorial, Progress, TutorialEdit, TutorialList } from '@/types/tutorial'
import { api } from './ApiService'

const TutorialService = {
    list: () => api('account').get<TutorialList>(`/tutorials`),
    progress: (id: string, p: Progress) => api('account').post(`/tutorials/${id}/progress`, p),
    welcomeSeen: (id: string) => api('account').post(`/tutorials/${id}/seen`),
    adminList: () => api('account').get<{ items: AdminTutorial[] }>(`/admin/tutorials`),
    // A new video is two steps: the service opens a Mux direct upload, then the browser sends the file straight to Mux.
    create: (edit: TutorialEdit) => api('account').post<{ id: string; upload_url: string }>(`/admin/tutorials`, edit),
    // Not through api(): the upload address belongs to Mux and must not receive our token.
    upload: (url: string, file: File) => axios.put(url, file, { headers: { 'Content-Type': file.type } }),
    update: (id: string, edit: TutorialEdit) => api('account').put<AdminTutorial>(`/admin/tutorials/${id}`, edit),
}

export default TutorialService
