// The rows of the pages `table-fit`: short, long (Vietnamese and Spanish) and empty values. The Blade page has the same ones.
export interface Loan { id: number; book: string; reader: string; category: string; due: string; copies: number; note: string }
export const loans: Loan[] = [
  { id: 1, book: 'Dế Mèn phiêu lưu ký', reader: 'Nguyễn Thị Phương Thảo', category: 'Văn học thiếu nhi Việt Nam thế kỷ hai mươi', due: '2027-01-05', copies: 3, note: '' },
  { id: 2, book: 'El ingenioso hidalgo don Quijote de la Mancha', reader: 'María Fernanda Rodríguez-Santamaría', category: 'Literatura', due: '2027-01-12', copies: 1, note: 'Pendiente de devolución' },
  { id: 3, book: 'averyveryverylongtitlewithoutanyspacethatcannotbreakanywhereatall', reader: 'Li', category: 'Test', due: '2027-02-01', copies: 12, note: '' },
]
