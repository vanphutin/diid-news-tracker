import { Controller, Get } from '@nestjs/common';

@Controller()
export class AppController {
  @Get()
  index(): { service: string; status: string } {
    return { service: 'dnt.server', status: 'ready' };
  }
}
