// RAG Service - Retrieval Augmented Generation for HHE Document Sources

import { RAGQuery, RAGResult } from '../types/index.js';

// Synthetic data representing different data sources
const SYNTHETIC_DATA = {
  // ETQ - Escalations, HHE and Product Issue Assessments
  etq: [
    {
      id: 'ETQ-2025-0891',
      product_code: 'MWA-2400',
      title: 'Microwave Ablation Probe - Temperature Overshoot Event',
      description: 'Healthcare provider reported that the NeuWave™ Microwave Ablation probe exhibited higher than expected temperatures during hepatocellular carcinoma ablation procedure.',
      severity: 'moderate',
      status: 'under_investigation',
      reported_date: '2025-01-15',
      complaint_count: 3,
      related_hhe: [],
    },
    {
      id: 'ETQ-2025-0756',
      product_code: 'MWA-2400',
      title: 'NeuWave Probe - Intermittent Power Delivery',
      description: 'Report of intermittent power delivery during liver tumor ablation, requiring procedure adjustment.',
      severity: 'minor',
      status: 'closed',
      reported_date: '2024-12-08',
      complaint_count: 1,
      related_hhe: ['HHE-2024-00892'],
    },
    {
      id: 'ETQ-2025-0445',
      product_code: 'CRYO-500',
      title: 'CRYOABLATION System - Ice Ball Formation Variance',
      description: 'Physician reported ice ball dimensions varied from expected parameters during renal tumor cryoablation.',
      severity: 'minor',
      status: 'closed',
      reported_date: '2024-10-22',
      complaint_count: 2,
      related_hhe: ['HHE-2024-00756'],
    },
  ],

  // OpenEvidence - Medical Journal Database
  openEvidence: [
    {
      id: 'OE-2024-45678',
      title: 'Thermal Ablation Techniques in Hepatocellular Carcinoma: A Systematic Review',
      authors: ['Chen L', 'Wang M', 'Patel R', 'Kim S'],
      journal: 'Journal of Interventional Oncology',
      year: 2024,
      abstract: 'This systematic review analyzes outcomes of microwave and radiofrequency ablation in HCC treatment. Key findings indicate that precise temperature control is critical for complete tumor necrosis while minimizing collateral damage...',
      relevance: 'high',
      pmid: '38456789',
    },
    {
      id: 'OE-2024-34567',
      title: 'Safety Profile of Percutaneous Microwave Ablation: Analysis of 2,500 Procedures',
      authors: ['Johnson A', 'Smith B', 'Lee C'],
      journal: 'Radiology',
      year: 2024,
      abstract: 'Analysis of safety outcomes across 2,500 microwave ablation procedures demonstrates a complication rate of 2.3%. Major complications including thermal injury to adjacent structures occurred in 0.8% of cases...',
      relevance: 'high',
      pmid: '38345678',
    },
    {
      id: 'OE-2023-23456',
      title: 'Temperature Monitoring Strategies During Hepatic Thermal Ablation',
      authors: ['Garcia M', 'Wilson D'],
      journal: 'Journal of Vascular and Interventional Radiology',
      year: 2023,
      abstract: 'Real-time temperature monitoring during hepatic ablation procedures significantly reduces the risk of incomplete ablation and thermal injury. Recommended safety margins and temperature thresholds are discussed...',
      relevance: 'high',
      pmid: '37234567',
    },
  ],

  // Quinn - Non-conformances and CAPA
  quinn: [
    {
      id: 'NC-2024-0234',
      product_code: 'MWA-2400',
      title: 'Calibration Variance in Power Output Module',
      type: 'non_conformance',
      status: 'closed',
      root_cause: 'Supplier component variation in power module affecting calibration precision',
      corrective_action: 'Implemented enhanced incoming inspection for power modules',
      effectiveness_date: '2024-08-15',
    },
    {
      id: 'CAPA-2024-0089',
      product_code: 'MWA-2400',
      title: 'Temperature Sensor Accuracy Improvement',
      type: 'capa',
      status: 'implemented',
      root_cause: 'Temperature sensor drift under high power conditions',
      corrective_action: 'Design modification to improve sensor thermal isolation and calibration algorithm update',
      effectiveness_date: '2024-11-01',
    },
    {
      id: 'NC-2024-0156',
      product_code: 'CRYO-500',
      title: 'Gas Flow Regulator Inconsistency',
      type: 'non_conformance',
      status: 'closed',
      root_cause: 'Manufacturing tolerance stack-up in regulator assembly',
      corrective_action: 'Tightened manufacturing tolerances and added 100% flow testing',
      effectiveness_date: '2024-06-20',
    },
  ],

  // Agile - Technical Documents and IFU
  agile: [
    {
      id: 'IFU-MWA-2400-REV-F',
      product_code: 'MWA-2400',
      title: 'NeuWave™ Microwave Ablation System - Instructions for Use',
      type: 'ifu',
      version: 'Rev F',
      effective_date: '2024-06-01',
      content: {
        intended_use: 'The NeuWave™ Microwave Ablation System is intended for use in the coagulation (ablation) of soft tissue during surgical procedures. The system is specifically indicated for hepatic ablation of tumors in patients who are not candidates for surgical resection.',
        contraindications: [
          'Use in patients with cardiac pacemakers or other implantable electronic devices without appropriate precautions',
          'Direct contact with major blood vessels',
          'Ablation of lesions in direct contact with the gallbladder, stomach, bowel, or other hollow viscera without appropriate thermal protection',
        ],
        warnings: [
          'Tissue temperatures may exceed predicted values. Monitor temperature continuously during procedure.',
          'Ensure proper grounding to prevent electrical burns.',
          'Use only with compatible accessories specified in this document.',
          'Risk of thermal injury to adjacent structures. Maintain recommended safety margins.',
        ],
        cautions: [
          'Verify probe integrity before each use.',
          'Follow recommended power and duration settings for specific tissue types.',
          'Consider using thermal protection techniques when ablating near critical structures.',
        ],
      },
    },
    {
      id: 'ENG-MWA-2400-001',
      product_code: 'MWA-2400',
      title: 'Thermal Profile Analysis - NeuWave MWA System',
      type: 'engineering_study',
      version: 'Rev A',
      date: '2023-09-15',
      summary: 'Engineering study characterizing thermal profiles under various power settings. Maximum temperature at probe tip: 150°C. Thermal gradient analysis shows 99.5% compliance with design specifications...',
    },
  ],

  // Accuris - ISO Standards
  accuris: [
    {
      id: 'ISO-13485-2016',
      title: 'Medical devices — Quality management systems — Requirements for regulatory purposes',
      standard_number: 'ISO 13485:2016',
      relevant_sections: ['7.3 Design and development', '7.5.6 Control of monitoring and measuring devices', '8.2.3 Monitoring and measurement of processes'],
      summary: 'Specifies requirements for a quality management system where an organization needs to demonstrate its ability to provide medical devices and related services that consistently meet customer and applicable regulatory requirements.',
    },
    {
      id: 'ISO-14971-2019',
      title: 'Medical devices — Application of risk management to medical devices',
      standard_number: 'ISO 14971:2019',
      relevant_sections: ['5 Risk analysis', '6 Risk evaluation', '7 Risk control'],
      summary: 'Specifies terminology, principles, and a process for risk management of medical devices, including software as a medical device and in vitro diagnostic medical devices.',
    },
    {
      id: 'IEC-60601-2-2',
      title: 'Medical electrical equipment - Particular requirements for the basic safety and essential performance of high frequency surgical equipment',
      standard_number: 'IEC 60601-2-2:2017',
      relevant_sections: ['201.8 Protection against electrical hazards', '201.11 Protection against excessive temperatures'],
      summary: 'Applies to high frequency surgical equipment used for the treatment of patients, including ablation equipment. Specifies safety requirements for thermal hazards.',
    },
  ],
};

export class RAGService {
  private chunkSize: number;
  private overlapSize: number;

  constructor() {
    this.chunkSize = parseInt(process.env.RAG_CHUNK_SIZE || '1000');
    this.overlapSize = parseInt(process.env.RAG_OVERLAP || '200');
  }

  async queryETQ(productCode: string): Promise<string> {
    const results = SYNTHETIC_DATA.etq.filter(
      item => item.product_code === productCode || productCode === '*'
    );

    if (results.length === 0) {
      return 'No ETQ records found for the specified product.';
    }

    return results.map(item => `
## ETQ Record: ${item.id}
- **Product Code:** ${item.product_code}
- **Title:** ${item.title}
- **Description:** ${item.description}
- **Severity:** ${item.severity}
- **Status:** ${item.status}
- **Reported Date:** ${item.reported_date}
- **Complaint Count:** ${item.complaint_count}
- **Related HHE:** ${item.related_hhe.join(', ') || 'None'}
`).join('\n---\n');
  }

  async queryOpenEvidence(query: string): Promise<string> {
    // Simulate semantic search with keyword matching
    const keywords = query.toLowerCase().split(' ');
    const results = SYNTHETIC_DATA.openEvidence.filter(item => 
      keywords.some(kw => 
        item.title.toLowerCase().includes(kw) || 
        item.abstract.toLowerCase().includes(kw)
      )
    );

    if (results.length === 0) {
      return 'No relevant clinical literature found.';
    }

    return results.map(item => `
## ${item.title}
- **Authors:** ${item.authors.join(', ')}
- **Journal:** ${item.journal} (${item.year})
- **PMID:** ${item.pmid}
- **Relevance:** ${item.relevance}

**Abstract:** ${item.abstract}
`).join('\n---\n');
  }

  async queryQuinn(productCode: string): Promise<string> {
    const results = SYNTHETIC_DATA.quinn.filter(
      item => item.product_code === productCode || productCode === '*'
    );

    if (results.length === 0) {
      return 'No Quinn (NC/CAPA) records found for the specified product.';
    }

    return results.map(item => `
## ${item.type.toUpperCase()}: ${item.id}
- **Product Code:** ${item.product_code}
- **Title:** ${item.title}
- **Status:** ${item.status}
- **Root Cause:** ${item.root_cause}
- **Corrective Action:** ${item.corrective_action}
- **Effectiveness Date:** ${item.effectiveness_date}
`).join('\n---\n');
  }

  async queryAgile(productCode: string): Promise<string> {
    const results = SYNTHETIC_DATA.agile.filter(
      item => item.product_code === productCode || productCode === '*'
    );

    if (results.length === 0) {
      return 'No Agile technical documents found for the specified product.';
    }

    return results.map(item => {
      if (item.type === 'ifu' && item.content) {
        return `
## ${item.title} (${item.version})
- **Document ID:** ${item.id}
- **Effective Date:** ${item.effective_date}

### Intended Use
${item.content.intended_use}

### Contraindications
${item.content.contraindications.map((c, i) => `${i + 1}. ${c}`).join('\n')}

### Warnings
${item.content.warnings.map((w, i) => `${i + 1}. ${w}`).join('\n')}

### Cautions
${item.content.cautions.map((c, i) => `${i + 1}. ${c}`).join('\n')}
`;
      } else {
        return `
## ${item.title} (${item.version})
- **Document ID:** ${item.id}
- **Type:** ${item.type}
- **Date:** ${(item as any).date || 'N/A'}

**Summary:** ${(item as any).summary || 'No summary available'}
`;
      }
    }).join('\n---\n');
  }

  async queryAccuris(regulatoryClass: string): Promise<string> {
    // Return all relevant ISO standards for medical devices
    const results = SYNTHETIC_DATA.accuris;

    return results.map(item => `
## ${item.title}
- **Standard Number:** ${item.standard_number}
- **Relevant Sections:** ${item.relevant_sections.join(', ')}

**Summary:** ${item.summary}
`).join('\n---\n');
  }

  async search(query: RAGQuery): Promise<RAGResult[]> {
    const results: RAGResult[] = [];

    for (const source of query.dataSources) {
      let sourceResults: string = '';
      
      switch (source) {
        case 'etq':
          sourceResults = await this.queryETQ('*');
          break;
        case 'openEvidence':
          sourceResults = await this.queryOpenEvidence(query.query);
          break;
        case 'quinn':
          sourceResults = await this.queryQuinn('*');
          break;
        case 'agile':
          sourceResults = await this.queryAgile('*');
          break;
        case 'accuris':
          sourceResults = await this.queryAccuris('*');
          break;
      }

      // Chunk the results
      const chunks = this.chunkText(sourceResults);
      chunks.forEach((chunk, index) => {
        results.push({
          id: `${source}-${index}`,
          source,
          content: chunk,
          metadata: { source },
          relevanceScore: this.calculateRelevance(chunk, query.query),
          chunkIndex: index,
        });
      });
    }

    // Sort by relevance and limit
    return results
      .sort((a, b) => b.relevanceScore - a.relevanceScore)
      .filter(r => r.relevanceScore >= query.minRelevanceScore)
      .slice(0, query.topK);
  }

  private chunkText(text: string): string[] {
    const chunks: string[] = [];
    let start = 0;

    while (start < text.length) {
      const end = Math.min(start + this.chunkSize, text.length);
      chunks.push(text.slice(start, end));
      start = end - this.overlapSize;
      if (start < 0) start = 0;
      if (start >= text.length) break;
    }

    return chunks;
  }

  private calculateRelevance(chunk: string, query: string): number {
    // Simple keyword-based relevance scoring
    const queryWords = query.toLowerCase().split(' ').filter(w => w.length > 2);
    const chunkLower = chunk.toLowerCase();
    
    let matches = 0;
    for (const word of queryWords) {
      if (chunkLower.includes(word)) {
        matches++;
      }
    }

    return queryWords.length > 0 ? matches / queryWords.length : 0;
  }
}

