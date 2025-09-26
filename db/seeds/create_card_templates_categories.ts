import { Knex } from 'knex';

const tableName = 'card_templates_categories';

export async function seed(knex: Knex): Promise<void> {
	await knex(tableName).del();
	
	await knex(tableName).insert([
		{
			cardTemplateId: 1,
			categoryId: 1
		},
		{
			cardTemplateId: 2,
			categoryId: 1
		}
	]);
}
