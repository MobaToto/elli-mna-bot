/**
 * Web Crawler Service Adapter
 * 
 * Wrapper um webCrawlerService, um IWebCrawlerService Interface zu implementieren
 */

import type { IWebCrawlerService } from '../core/interfaces.js'
import type { CompanySearchResult, ContactSearchResult } from '../core/types.js'
import { webCrawlerService } from './webCrawlerService.js'

export class WebCrawlerServiceAdapter implements IWebCrawlerService {
  async researchCompanies(
    query: string,
    criteria?: any
  ): Promise<CompanySearchResult[]> {
    const results = await webCrawlerService.researchCompanies(query, criteria)
    
    // Transformiere zu CompanySearchResult mit IDs
    return results.map((result, index) => ({
      id: this.generateId('company', result.name, index),
      name: result.name,
      website: result.website,
      industry: result.industry,
      location: result.location,
      description: result.description,
      employees: result.employees,
      revenue: result.revenue,
      contacts: result.contacts?.map((c, ci) => ({
        id: this.generateId('contact', c.name, ci),
        name: c.name,
        email: c.email,
        phone: c.phone,
        title: c.title,
        company: c.company,
        linkedin: c.linkedin,
        sources: c.sources,
        confidence: c.confidence,
      })) || [],
      sources: result.sources,
      confidence: result.confidence,
      metadata: {},
    }))
  }

  async findContactsForCompany(
    companyName: string,
    filters?: any
  ): Promise<ContactSearchResult[]> {
    const contacts = await webCrawlerService.findContactsForCompany(companyName, filters)
    
    // Transformiere zu ContactSearchResult mit IDs
    return contacts.map((contact, index) => ({
      id: this.generateId('contact', contact.name, index),
      name: contact.name,
      email: contact.email,
      phone: contact.phone,
      title: contact.title,
      company: contact.company,
      linkedin: contact.linkedin,
      sources: contact.sources,
      confidence: contact.confidence,
    }))
  }

  async getCompanyDetails(companyName: string): Promise<CompanySearchResult | null> {
    const result = await webCrawlerService.getCompanyDetails(companyName)
    
    if (!result) return null
    
    // Transformiere zu CompanySearchResult mit ID
    return {
      id: this.generateId('company', result.name, 0),
      name: result.name,
      website: result.website,
      industry: result.industry,
      location: result.location,
      description: result.description,
      employees: result.employees,
      revenue: result.revenue,
      contacts: result.contacts?.map((c, ci) => ({
        id: this.generateId('contact', c.name, ci),
        name: c.name,
        email: c.email,
        phone: c.phone,
        title: c.title,
        company: c.company,
        linkedin: c.linkedin,
        sources: c.sources,
        confidence: c.confidence,
      })) || [],
      sources: result.sources,
      confidence: result.confidence,
      metadata: {},
    }
  }

  private generateId(type: string, name: string, index: number): string {
    const sanitized = name
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '-')
      .substring(0, 50)
    return `${type}-${sanitized}-${Date.now()}-${index}`
  }
}

