export interface Game {
    readonly id: number;
    readonly gameTypeId: number;
    readonly categoryId: number;
    readonly score: number;
    readonly createdAt: Date;
}