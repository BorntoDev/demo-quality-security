import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { type AuthUser, Role } from '../common/auth/auth-user.js';
import { CurrentUser, Roles } from '../common/auth/decorators.js';
import type { Paginated } from '../common/pagination/pagination.js';
import { ParseIdPipe } from '../common/pipes/parse-id.pipe.js';
import { CreateRequestDto } from './dto/create-request.dto.js';
import { ListRequestsQueryDto } from './dto/list-requests-query.dto.js';
import { RejectRequestDto } from './dto/reject-request.dto.js';
import { PaginatedRequestsDto, RequestResponseDto } from './dto/request-response.dto.js';
import { RequestsService } from './requests.service.js';

@ApiTags('requests')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Missing, invalid or expired token' })
@Controller('requests')
export class RequestsController {
  constructor(private readonly requestsService: RequestsService) {}

  @Get()
  @ApiOperation({
    summary: 'List requests',
    description: 'Users receive their own requests; admins receive every request.',
  })
  @ApiOkResponse({ type: PaginatedRequestsDto })
  list(
    @CurrentUser() user: AuthUser,
    @Query() query: ListRequestsQueryDto,
  ): Promise<Paginated<RequestResponseDto>> {
    return this.requestsService.list(user, query);
  }

  @Post()
  @Roles(Role.USER)
  @ApiOperation({ summary: 'Submit a new request (USER)' })
  @ApiCreatedResponse({ type: RequestResponseDto })
  @ApiBadRequestResponse({ description: 'Validation failed' })
  @ApiForbiddenResponse({ description: 'Admins cannot submit requests' })
  create(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateRequestDto,
  ): Promise<RequestResponseDto> {
    return this.requestsService.create(user, dto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Request detail (owner or ADMIN)' })
  @ApiOkResponse({ type: RequestResponseDto })
  @ApiNotFoundResponse({ description: 'Not found, or not visible to the current user' })
  getById(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIdPipe) id: number,
  ): Promise<RequestResponseDto> {
    return this.requestsService.getById(user, id);
  }

  @Post(':id/approve')
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Approve a pending request (ADMIN)' })
  @ApiOkResponse({ type: RequestResponseDto })
  @ApiForbiddenResponse({ description: 'Only admins can review requests' })
  @ApiConflictResponse({ description: 'The request has already been reviewed' })
  approve(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIdPipe) id: number,
  ): Promise<RequestResponseDto> {
    return this.requestsService.approve(user, id);
  }

  @Post(':id/reject')
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reject a pending request with a reason (ADMIN)' })
  @ApiOkResponse({ type: RequestResponseDto })
  @ApiBadRequestResponse({ description: 'Rejection reason is required' })
  @ApiForbiddenResponse({ description: 'Only admins can review requests' })
  @ApiConflictResponse({ description: 'The request has already been reviewed' })
  reject(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: RejectRequestDto,
  ): Promise<RequestResponseDto> {
    return this.requestsService.reject(user, id, dto.reason);
  }
}
