export const orders = Array.from({ length: 24 }, (_, i) => ({ id: 1040 + i, customer: ['An Nguyen', 'Binh Tran', 'Chi Le'][i % 3]!, total: 120 + ((i * 37) % 200), paid: i % 4 > 0 }))
export type Order = (typeof orders)[number]
