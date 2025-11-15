import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3001/api'

export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
}

class ApiService {
  private client = axios.create({
    baseURL: API_BASE_URL,
    headers: {
      'Content-Type': 'application/json',
    },
  })

  async sendMessage(message: string, context?: Record<string, any>): Promise<ApiResponse<string>> {
    try {
      const response = await this.client.post('/chat', {
        message,
        context,
      })
      return { success: true, data: response.data.response }
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.error || 'Fehler beim Senden der Nachricht',
      }
    }
  }

  async searchInvestors(targetCompany: string, criteria?: Record<string, any>): Promise<ApiResponse<any[]>> {
    try {
      const response = await this.client.post('/investors/search', {
        targetCompany,
        criteria,
      })
      return { success: true, data: response.data.investors }
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.error || 'Fehler bei der Investorensuche',
      }
    }
  }

  async researchCompanies(query: string, filters?: Record<string, any>): Promise<ApiResponse<any[]>> {
    try {
      const response = await this.client.post('/companies/research', {
        query,
        filters,
      })
      return { success: true, data: response.data.companies }
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.error || 'Fehler bei der Firmenrecherche',
      }
    }
  }

  async enrichCRM(data: any[]): Promise<ApiResponse<{ imported: number; errors: number }>> {
    try {
      const response = await this.client.post('/crm/enrich', { data })
      return { success: true, data: response.data.result }
    } catch (error: any) {
      return {
        success: false,
        error: error.response?.data?.error || 'Fehler beim CRM-Import',
      }
    }
  }
}

export const apiService = new ApiService()

