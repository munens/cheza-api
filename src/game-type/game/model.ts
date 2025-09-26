export interface CreateGameRequestParams {
	gameTypeId: string;
	categoryId: string;
}

export interface GetGameScoreRequestParams {
	gameTypeId: string;
	categoryId: string;
	gameId: string;
}

export interface UpdateGameScoreRequestParams {
	gameTypeId: string;
	categoryId: string;
	gameId: string;
	cardId: string;
}

export interface UpdateGameScoreRequestBody {
	score: 1 | 0;
} 