import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Res,
  Req,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  AuthenticatedIdentityGuard,
  StoreAdminGuard,
} from '../security/request-identity';
import type { AuthenticatedRequest } from '../security/request-identity';
import {
  AdditionalStoreRequestDto,
  ChangeStoreDto,
  CreateStoreDto,
  StoreDecisionDto,
  StoreRequestReviewDto,
} from './dto/store.dto';
import { StoreService } from './store.service';
import { Public } from '../auth/decorators/public.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import { SkipThrottle } from '@nestjs/throttler';

const validationPipe = new ValidationPipe({
  transform: true,
  whitelist: true,
  forbidNonWhitelisted: true,
});

@Controller('stores')
export class StoreController {
  constructor(private readonly stores: StoreService) {}

  @Post()
  @UseGuards(AuthenticatedIdentityGuard)
  @UsePipes(validationPipe)
  create(@Req() request: AuthenticatedRequest, @Body() dto: CreateStoreDto) {
    return this.stores.createDraft(request.user!.id, dto);
  }

  @Get('mine')
  @UseGuards(AuthenticatedIdentityGuard)
  mine(@Req() request: AuthenticatedRequest) {
    return this.stores.findMine(request.user!.id);
  }

  @Post('additional-requests')
  @UseGuards(AuthenticatedIdentityGuard)
  @UsePipes(validationPipe)
  requestAdditionalStore(
    @Req() request: AuthenticatedRequest,
    @Body() dto: AdditionalStoreRequestDto,
  ) {
    return this.stores.requestAdditionalStore(request.user!.id, dto);
  }

  @Get('additional-requests')
  @UseGuards(AuthenticatedIdentityGuard)
  myAdditionalStoreRequests(@Req() request: AuthenticatedRequest) {
    return this.stores.myAdditionalStoreRequests(request.user!.id);
  }

  @Get('public/:slug/products')
  @Public()
  @SkipThrottle()
  publicProducts(@Param('slug') slug: string) {
    return this.stores.publicProducts(slug);
  }

  @Get('public/:slug')
  @Public()
  @SkipThrottle()
  async publicStore(
    @Param('slug') slug: string,
    @Res({ passthrough: true }) response: Response,
  ) {
    const store = await this.stores.publicStore(slug);
    if (store.slug !== slug) {
      response.status(301);
      response.setHeader(
        'Location',
        `/stores/public/${encodeURIComponent(store.slug)}`,
      );
    }
    return store;
  }

  @Get('admin/review-queue')
  @Roles('ADMIN')
  @UseGuards(AuthenticatedIdentityGuard, StoreAdminGuard)
  reviewQueue() {
    return this.stores.adminReviewQueue();
  }

  @Get('admin/additional-store-requests')
  @Roles('ADMIN')
  @UseGuards(AuthenticatedIdentityGuard, StoreAdminGuard)
  additionalStoreQueue() {
    return this.stores.adminRequestsQueue();
  }

  @Get('admin/change-requests')
  @Roles('ADMIN')
  @UseGuards(AuthenticatedIdentityGuard, StoreAdminGuard)
  changeQueue() {
    return this.stores.adminChangeQueue();
  }

  @Get('admin/change-requests/:id')
  @Roles('ADMIN')
  @UseGuards(AuthenticatedIdentityGuard, StoreAdminGuard)
  changeDetails(@Param('id') id: string) {
    return this.stores.adminChangeDetails(id);
  }

  @Get('admin/:id')
  @Roles('ADMIN')
  @UseGuards(AuthenticatedIdentityGuard, StoreAdminGuard)
  adminDetails(@Param('id') id: string) {
    return this.stores.adminDetails(id);
  }

  @Post('admin/:id/approve')
  @Roles('ADMIN')
  @UseGuards(AuthenticatedIdentityGuard, StoreAdminGuard)
  approve(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.stores.approveStore(request.user!.id, id);
  }

  @Post('admin/:id/reject')
  @Roles('ADMIN')
  @UseGuards(AuthenticatedIdentityGuard, StoreAdminGuard)
  @UsePipes(validationPipe)
  reject(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: StoreDecisionDto,
  ) {
    return this.stores.rejectStore(request.user!.id, id, dto);
  }

  @Post('admin/:id/suspend')
  @Roles('ADMIN')
  @UseGuards(AuthenticatedIdentityGuard, StoreAdminGuard)
  @UsePipes(validationPipe)
  suspend(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: StoreDecisionDto,
  ) {
    return this.stores.suspendStore(request.user!.id, id, dto);
  }

  @Post('admin/:id/reinstate')
  @Roles('ADMIN')
  @UseGuards(AuthenticatedIdentityGuard, StoreAdminGuard)
  reinstate(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.stores.reinstateStore(request.user!.id, id);
  }

  @Post('admin/additional-store-requests/:id/approve')
  @Roles('ADMIN')
  @UseGuards(AuthenticatedIdentityGuard, StoreAdminGuard)
  @UsePipes(validationPipe)
  approveAdditional(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: StoreRequestReviewDto,
  ) {
    return this.stores.decideAdditionalStoreRequest(
      request.user!.id,
      id,
      true,
      dto,
    );
  }

  @Post('admin/additional-store-requests/:id/reject')
  @Roles('ADMIN')
  @UseGuards(AuthenticatedIdentityGuard, StoreAdminGuard)
  @UsePipes(validationPipe)
  rejectAdditional(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: StoreRequestReviewDto,
  ) {
    return this.stores.decideAdditionalStoreRequest(
      request.user!.id,
      id,
      false,
      dto,
    );
  }

  @Post('admin/change-requests/:id/approve')
  @Roles('ADMIN')
  @UseGuards(AuthenticatedIdentityGuard, StoreAdminGuard)
  @UsePipes(validationPipe)
  approveChange(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: StoreRequestReviewDto,
  ) {
    return this.stores.decideStoreChange(request.user!.id, id, true, dto);
  }

  @Post('admin/change-requests/:id/reject')
  @Roles('ADMIN')
  @UseGuards(AuthenticatedIdentityGuard, StoreAdminGuard)
  @UsePipes(validationPipe)
  rejectChange(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: StoreRequestReviewDto,
  ) {
    return this.stores.decideStoreChange(request.user!.id, id, false, dto);
  }

  @Get(':id/audit')
  @UseGuards(AuthenticatedIdentityGuard)
  audit(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.stores.auditHistory(request.user!.id, id);
  }

  @Get(':id/change-requests')
  @UseGuards(AuthenticatedIdentityGuard)
  ownerChangeRequests(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    return this.stores.ownerChangeRequests(request.user!.id, id);
  }

  @Get(':id/products')
  @UseGuards(AuthenticatedIdentityGuard)
  sellerProducts(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
  ) {
    return this.stores.sellerProducts(request.user!.id, id);
  }

  @Get(':id/orders')
  @UseGuards(AuthenticatedIdentityGuard)
  sellerOrders(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.stores.sellerOrders(request.user!.id, id);
  }

  @Get(':id/summary')
  @UseGuards(AuthenticatedIdentityGuard)
  sellerSummary(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.stores.sellerSummary(request.user!.id, id);
  }

  @Post(':id/submit')
  @UseGuards(AuthenticatedIdentityGuard)
  submit(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.stores.submit(request.user!.id, id);
  }

  @Post(':id/activate')
  @UseGuards(AuthenticatedIdentityGuard)
  activate(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.stores.activate(request.user!.id, id);
  }

  @Post(':id/deactivate')
  @UseGuards(AuthenticatedIdentityGuard)
  deactivate(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.stores.deactivate(request.user!.id, id);
  }

  @Post(':id/changes')
  @UseGuards(AuthenticatedIdentityGuard)
  @UsePipes(validationPipe)
  requestChanges(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: ChangeStoreDto,
  ) {
    return this.stores.requestChanges(request.user!.id, id, dto);
  }

  @Patch(':id')
  @UseGuards(AuthenticatedIdentityGuard)
  @UsePipes(validationPipe)
  updateDraft(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: string,
    @Body() dto: CreateStoreDto,
  ) {
    return this.stores.updateDraft(request.user!.id, id, dto);
  }

  @Get(':id')
  @UseGuards(AuthenticatedIdentityGuard)
  getMine(@Req() request: AuthenticatedRequest, @Param('id') id: string) {
    return this.stores.getMine(request.user!.id, id);
  }
}
