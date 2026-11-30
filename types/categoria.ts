export interface Categoria {
    id: string;
    nombre: string;
    tipo: 'dulce' | 'salado' | 'bebida' | 'combo';
    createdAt: string;
    updatedAt: string;
}
