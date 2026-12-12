export const LABS_DEMO_ROUTE = '/?demo=labs';
export const isLabsDemo = (search: string) => new URLSearchParams(search).get('demo') === 'labs';
