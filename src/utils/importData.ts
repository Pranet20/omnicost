/**
 * OmniCost: Enterprise AI & Cloud FinOps Command Center
 * Dynamic JSON & CSV Data Parser / Importer Utility
 */

import type { OmniResource, Provider, ResourceStatus, CostCenter } from '../types';

export interface ImportResult {
  success: boolean;
  resources: OmniResource[];
  error?: string;
  count: number;
}

export function parseImportedData(rawContent: string, fileName: string): ImportResult {
  const trimmed = rawContent.trim();
  if (!trimmed) {
    return { success: false, resources: [], error: 'Uploaded file is empty.', count: 0 };
  }

  // Attempt JSON parsing
  if (fileName.toLowerCase().endsWith('.json') || trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      const items = Array.isArray(parsed) ? parsed : [parsed];

      if (!items.length || items.some(item => !item || typeof item !== 'object' || Array.isArray(item))) {
        throw new Error('Expected one or more resource objects.');
      }
      const validResources: OmniResource[] = items.map((item, idx) => normalizeResourceItem(item, idx));
      return { success: true, resources: validResources, count: validResources.length };
    } catch (e: any) {
      return { success: false, resources: [], error: `JSON Parse Error: ${e.message}`, count: 0 };
    }
  }

  // Attempt CSV parsing
  try {
    const [head, ...rows] = csvRows(trimmed);
    if (!head || !rows.length) throw new Error('Include a header and at least one resource.');
    const headers = head.map(value => value.trim().toLowerCase());
    if (headers.some(h => !h) || new Set(headers).size !== headers.length) {
      throw new Error('Headers must be unique and non-empty.');
    }
    const resources = rows.map((row, index) => {
      if (row.length !== headers.length) throw new Error(`Check the column count in record ${index + 1}.`);
      const fields = Object.fromEntries(headers.map((name, col) => [name, row[col].trim()]));
      return normalizeResourceFromCSV(fields, index + 1);
    });
    return { success: true, resources, count: resources.length };
  } catch (e: any) {
    return { success: false, resources: [], error: `CSV Parse Error: ${e.message}`, count: 0 };
  }
}

function csvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  let closed = false;
  for (let i = 0; i <= text.length; i++) {
    const char = text[i] ?? '\n';
    if (quoted) {
      if (char !== '"') field += char;
      else if (text[i + 1] === '"') { field += '"'; i++; }
      else { quoted = false; closed = true; }
    } else if (char === ',' || char === '\r' || char === '\n') {
      row.push(field);
      field = '';
      closed = false;
      if (char !== ',') {
        if (row.some(value => value.trim())) rows.push(row);
        row = [];
      }
    } else if (!field && !closed && char === '"') quoted = true;
    else if (closed && char.trim()) throw new Error('Unexpected text after a closing quote.');
    else field += char;
  }
  if (quoted) throw new Error('Unclosed quoted field.');
  return rows;
}

function amount(value: unknown, fallback: number): number {
  if (value == null || (typeof value === 'string' && !value.trim())) return fallback;
  if ((typeof value !== 'number' && typeof value !== 'string') || !Number.isFinite(Number(value))) {
    throw new Error('Costs must be finite numbers.');
  }
  return Number(value);
}

function normalizeResourceItem(item: any, idx: number): OmniResource {
  const id = item.id || `custom-res-${Date.now()}-${idx}`;
  if (typeof item.name !== 'string' || !item.name.trim()) throw new Error('Each resource needs a name.');
  const name = item.name.trim();
  const provider: Provider = (item.provider?.toUpperCase() || 'AWS') as Provider;
  const status: ResourceStatus = (item.status?.toUpperCase() || 'ACTIVE') as ResourceStatus;
  const costCenter: CostCenter = (item.costCenter?.toUpperCase() || 'ENGINEERING') as CostCenter;
  const hourlyCost = amount(item.hourlyCost, NaN);
  if (!Number.isFinite(hourlyCost)) throw new Error('Include hourlyCost (CSV also accepts rate or cost).');
  const totalSpend = amount(item.totalSpend, Number((hourlyCost * 720).toFixed(2)));
  if (!Number.isFinite(totalSpend)) throw new Error('Spend exceeds supported range.');
  const region = item.region || 'us-east-1';
  const tags = typeof item.tags === 'object' && item.tags !== null ? item.tags : { Environment: 'Custom', Owner: 'Import' };
  const type = item.type === 'LLM' || ['OPENAI', 'ANTHROPIC', 'COHERE', 'MISTRAL'].includes(provider) ? 'LLM' : 'CLOUD';

  if (type === 'LLM') {
    return {
      id,
      name,
      type: 'LLM',
      provider: provider as any,
      status,
      costCenter,
      hourlyCost,
      totalSpend,
      createdAt: item.createdAt || new Date().toISOString(),
      region,
      tags,
      modelName: item.modelName || name,
      metrics: item.metrics || {
        promptTokens: 450000,
        completionTokens: 120000,
        cachedTokens: 150000,
        latencyMs: 340,
        costPerQuery: 0.012
      }
    };
  }

  return {
    id,
    name,
    type: 'CLOUD',
    provider: provider as any,
    status,
    costCenter,
    hourlyCost,
    totalSpend,
    createdAt: item.createdAt || new Date().toISOString(),
    region,
    tags,
    resourceType: item.resourceType || 'EC2_COMPUTE',
    metrics: item.metrics || {
      cpuUtilization: 42.5,
      memoryUtilization: 58.2,
      networkIOMb: 124.5,
      diskReadWriteIOPS: 850
    }
  };
}

function normalizeResourceFromCSV(row: Record<string, string>, idx: number): OmniResource {
  const name = row['name'] || row['resourcename'] || row['asset'];
  const providerRaw = (row['provider'] || row['vendor'] || 'AWS').toUpperCase();
  const isLLM = ['OPENAI', 'ANTHROPIC', 'COHERE', 'MISTRAL'].includes(providerRaw) || (row['type'] || '').toUpperCase() === 'LLM';
  const provider: Provider = (['AWS', 'GCP', 'AZURE', 'OPENAI', 'ANTHROPIC', 'COHERE', 'MISTRAL'].includes(providerRaw) ? providerRaw : 'AWS') as Provider;
  const status: ResourceStatus = (['ACTIVE', 'IDLE', 'CRITICAL', 'THROTTLED', 'TERMINATED'].includes((row['status'] || '').toUpperCase()) ? row['status'].toUpperCase() : 'ACTIVE') as ResourceStatus;
  const costCenter: CostCenter = (['ENGINEERING', 'DATA_SCIENCE', 'PRODUCT', 'MARKETING', 'RESEARCH'].includes((row['costcenter'] || '').toUpperCase()) ? row['costcenter'].toUpperCase() : 'ENGINEERING') as CostCenter;

  const hourlyCost = row['hourlycost'] || row['rate'] || row['cost'];
  const totalSpend = row['totalspend'] || row['spend'] || row['total'];

  return normalizeResourceItem({
    id: row['id'] || `csv-${Date.now()}-${idx}`,
    name,
    provider,
    status,
    costCenter,
    hourlyCost,
    totalSpend,
    region: row['region'] || 'us-east-1',
    type: isLLM ? 'LLM' : 'CLOUD'
  }, idx);
}
