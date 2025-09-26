import { Knex } from 'knex';

const tableName = 'game_types';

export async function seed(knex: Knex): Promise<void> {
	await knex(tableName).del();
	
	await knex(tableName).insert([
		{
			name: '1v1',
			gameLength: 60000,
			questionCount: 20
		},
	]);
}
