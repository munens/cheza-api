export interface CardTemplate {
    readonly id: number;
    readonly prompt: string;
    readonly isActive: boolean
    readonly createdAt: Date;
}