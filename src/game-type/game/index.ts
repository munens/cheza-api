import {BaseModule} from '../../model';
import {Knex} from 'knex';
import {GameController} from './controller';
import {GameService} from './service';
import {GameRepository} from './repository';
import {AccessControlModule} from '../../access-control';

export class GameModule extends BaseModule {

	controller: GameController;
	private service: GameService;
	private gameRepository: GameRepository;

	init(knexClient: Knex): void {
		this.gameRepository = new GameRepository(knexClient);
		this.service = new GameService(this.gameRepository);
		
		const accessControlModule = new AccessControlModule();
		this.controller = new GameController(this.service, accessControlModule.service);
	}
}
