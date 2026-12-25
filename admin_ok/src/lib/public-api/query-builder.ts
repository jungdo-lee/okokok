interface FieldSchema {
  name: string;
  type: string;
  [key: string]: unknown;
}

/**
 * Apply filter parameters to a Supabase query.
 * Supports: filter[field]=value, filter[field_ne]=value, filter[field_gt]=value, etc.
 * Fields are looked up in the JSONB `data` column.
 */
export function applyFilters(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  query: any,
  searchParams: URLSearchParams,
  fieldSchema: FieldSchema[]
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): any {
  let q = query;
  const fieldNames = new Set(fieldSchema.map(f => f.name));

  for (const [key, value] of Array.from(searchParams.entries())) {
    if (!key.startsWith('filter[') || !key.endsWith(']')) continue;

    const filterExpr = key.slice(7, -1); // extract content between filter[ and ]

    // Parse operator suffix
    let fieldName = filterExpr;
    let operator = 'eq';

    const operatorSuffixes = ['_ne', '_gt', '_gte', '_lt', '_lte', '_contains', '_in', '_exists'];
    for (const suffix of operatorSuffixes) {
      if (filterExpr.endsWith(suffix)) {
        fieldName = filterExpr.slice(0, -suffix.length);
        operator = suffix.slice(1); // remove leading underscore
        break;
      }
    }

    // Handle system fields (id, status, created_at, updated_at)
    const systemFields = ['id', 'status', 'created_at', 'updated_at'];
    const isSystemField = systemFields.includes(fieldName);

    if (!isSystemField && !fieldNames.has(fieldName)) continue;

    const column = isSystemField ? fieldName : `data->>${fieldName}`;

    switch (operator) {
      case 'eq':
        q = q.eq(column, value);
        break;
      case 'ne':
        q = q.neq(column, value);
        break;
      case 'gt':
        q = q.gt(column, value);
        break;
      case 'gte':
        q = q.gte(column, value);
        break;
      case 'lt':
        q = q.lt(column, value);
        break;
      case 'lte':
        q = q.lte(column, value);
        break;
      case 'contains':
        q = q.ilike(column, `%${value}%`);
        break;
      case 'in': {
        const values = value.split(',');
        q = q.in(column, values);
        break;
      }
      case 'exists':
        if (value === 'true') {
          q = q.not(column, 'is', null);
        } else {
          q = q.is(column, null);
        }
        break;
    }
  }

  return q;
}

/**
 * Apply sort parameter. Format: `-field` for DESC, `field` for ASC.
 * Multiple fields separated by comma.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function applySort(query: any, sortParam: string | null): any {
  if (!sortParam) return query;

  let q = query;
  const fields = sortParam.split(',');

  for (const field of fields) {
    const trimmed = field.trim();
    if (!trimmed) continue;

    if (trimmed.startsWith('-')) {
      const fieldName = trimmed.slice(1);
      const systemFields = ['id', 'created_at', 'updated_at', 'status'];
      const column = systemFields.includes(fieldName) ? fieldName : `data->>${fieldName}`;
      q = q.order(column, { ascending: false });
    } else {
      const systemFields = ['id', 'created_at', 'updated_at', 'status'];
      const column = systemFields.includes(trimmed) ? trimmed : `data->>${trimmed}`;
      q = q.order(column, { ascending: true });
    }
  }

  return q;
}

/**
 * Select specific fields from response data.
 * Fields param: comma-separated field names.
 */
export function selectFields(
  data: Record<string, unknown>,
  fieldsParam: string | null
): Record<string, unknown> {
  if (!fieldsParam) return data;

  const requestedFields = new Set(fieldsParam.split(',').map(f => f.trim()));
  const result: Record<string, unknown> = {};

  // Always include id and meta
  result.id = data.id;
  if (data.created_at) result.created_at = data.created_at;
  if (data.updated_at) result.updated_at = data.updated_at;

  // Filter the data object
  if (data.data && typeof data.data === 'object') {
    const filtered: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(data.data as Record<string, unknown>)) {
      if (requestedFields.has(key)) {
        filtered[key] = value;
      }
    }
    result.data = filtered;
  }

  return result;
}
