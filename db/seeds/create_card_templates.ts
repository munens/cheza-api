import { Knex } from 'knex';

const tableName = 'card_templates';

export async function seed(knex: Knex): Promise<void> {
	await knex(tableName).del();
	
	await knex(tableName).insert([
		{
			prompt: 'Gor Mahia FC',
			isActive: true,
			createdAt: new Date(),
		},
		{
			prompt: 'AFC Leopards',
			isActive: true,
			createdAt: new Date(),
		}
	]);
}
