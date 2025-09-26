import {GameTypeRepository} from './repository';
import {BaseModule} from '../model';
import {Knex} from 'knex';
import {GameTypeService} from './service';
import {GameTypeController} from './controller';
import {GameModule} from './game';

export class GameTypeModule extends BaseModule {
	controller: GameTypeController;
	private service: GameTypeService;
	private repository: GameTypeRepository;

	private gameModule: GameModule;

	init(knexClient: Knex): void {
		this.repository = new GameTypeRepository(knexClient);
		this.service = new GameTypeService(this.repository);

		this.gameModule = new GameModule();
		this.gameModule.init(knexClient);

		this.controller = new GameTypeController(this.service, this.gameModule.controller);
	}
}
