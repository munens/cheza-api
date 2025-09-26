import { Knex } from 'knex';

const tableName = 'categories';

export async function seed(knex: Knex): Promise<void> {
	await knex(tableName).del();
	
	await knex(tableName).insert([
		{
			name: 'Test category',
			description: 'This is a test category that happens to have Kenyan Football teams at the moment',
			callout: 'Try to guess the test category',
		},

	]);
}