import {Game} from '../game';
import {GameType} from '../game-type';
import {Category} from '../category';

export interface GameScoreDto {
	readonly game: Game;
	readonly gameType: GameType;
	readonly category: Category;
	readonly score: number;
}