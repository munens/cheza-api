import {CardPrompt} from '../card-prompt';
import {Category} from '../category';
import {GameType} from '../game-type';

export interface GameDto {
	readonly id: number;
	readonly gameType: GameType;
	readonly category: Category;
	readonly prompts: ReadonlyArray<CardPrompt>;
	readonly createdAt: Date;
}