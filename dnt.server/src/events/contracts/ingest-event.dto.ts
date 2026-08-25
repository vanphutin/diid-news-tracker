import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

class PageDto {
  @IsUrl() url!: string;
  @IsUrl() canonicalUrl!: string;
  @IsString() @MaxLength(253) domain!: string;
  @IsString() @MaxLength(1000) title!: string;
}

class BrowserDto {
  @IsInt() tabId!: number;
  @IsOptional() @IsInt() windowId?: number;
  @IsBoolean() pageVisible!: boolean;
  @IsBoolean() windowFocused!: boolean;
}

class ActivityDto {
  @IsString() @MaxLength(50) interactionType!: string;
  @IsInt() @Min(0) idleForMs!: number;
}

class ArticleDto {
  @IsString() @MaxLength(500_000) content!: string;
  @IsInt() @Min(0) wordCount!: number;
}

export class IngestEventDto {
  @ApiProperty({ example: 1 }) @IsIn([1]) schemaVersion!: number;
  @IsUUID() eventId!: string;
  @IsUUID() sessionId!: string;
  @IsUUID() installationId!: string;
  @IsInt() @Min(0) sequence!: number;
  @IsIn(['PAGE_ENTER', 'PAGE_ACTIVE', 'PAGE_INACTIVE', 'PAGE_LEAVE']) eventType!: string;
  @IsString() occurredAt!: string;
  @IsObject() @ValidateNested() @Type(() => PageDto) page!: PageDto;
  @IsObject() @ValidateNested() @Type(() => BrowserDto) browser!: BrowserDto;
  @IsOptional() @IsObject() @ValidateNested() @Type(() => ActivityDto) activity?: ActivityDto;
  @IsOptional() @IsObject() @ValidateNested() @Type(() => ArticleDto) article?: ArticleDto;
  @IsOptional() @IsString() @MaxLength(100) reason?: string;
}
export class IngestBatchDto {
  @ApiProperty({ type: [IngestEventDto], maxItems: 100 })
  @IsArray()
  @ArrayMaxSize(100)
  @ValidateNested({ each: true })
  @Type(() => IngestEventDto)
  events!: IngestEventDto[];
}
