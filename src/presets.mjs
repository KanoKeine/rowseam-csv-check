export const templates = {
  contacts: [
    ['name', 'Full name', '姓名', 'text', 1, 0],
    ['email', 'Email', '邮箱', 'email', 1, 1],
    ['company', 'Company', '公司', 'text', 0, 0],
    ['id', 'Customer ID', '客户编号', 'text', 0, 1],
  ],
  products: [
    ['sku', 'SKU', '商品编码', 'text', 1, 1],
    ['title', 'Product name', '商品名称', 'text', 1, 0],
    ['quantity', 'Stock', '库存', 'integer', 1, 0],
    ['price', 'Unit price', '单价', 'number', 0, 0],
  ],
  orders: [
    ['order_id', 'Order ID', '订单号', 'text', 1, 1],
    ['date', 'Order date', '下单日期', 'date', 1, 0],
    ['quantity', 'Quantity', '数量', 'integer', 1, 0],
    ['amount', 'Amount', '金额', 'number', 1, 0],
    ['note', 'Notes', '备注', 'text', 0, 0],
  ],
}
export function starter(kind = 'products', lang = 'en') {
  return templates[kind].map(([key, en, zh, type, required, unique]) => ({
    key,
    label: lang === 'zh' ? zh : en,
    type,
    required: !!required,
    unique: !!unique,
  }))
}
export const samples = {
  products:
    '00102,Tea cup,8,14.50\n00109,Teapot,12,39.00\n00109,Blue plate,7,21.00\n00115,Linen napkin,3.5,8.00\n00121,Tray,2,19.50',
  contacts:
    'Ada Wells,ada@example.org,"Paper, Ink",007\nMin Chen,min.example.org,West Hill,009\nRosa Lin,,Studio Fern,014',
  orders:
    '00081,2028-02-29,3,48.50,"Gift, blue"\n00082,2027-02-29,2,28.50,\n00083,2028-03-12,1.5,8.00,',
}
