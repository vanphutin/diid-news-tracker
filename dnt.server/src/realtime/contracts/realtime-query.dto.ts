import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';
export class RealtimeQueryDto {
  @ApiPropertyOptional() @IsOptional() @IsUUID() installationId?: string;
}
