import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/app-error.js';
import { ERROR_CODES } from '../errors/codes.js';
import { OfferRepository } from '../repositories/offer.repository.js';
import {
  listOffersQuerySchema,
  offerInputSchema,
} from '../schemas/offer.schema.js';
import { OfferService } from '../services/offer.service.js';
import type { AuthenticatedRequest } from '../types/request.js';

interface OfferParams {
  offer_id: string;
}

export class OfferController {
  private readonly offers = new OfferService(new OfferRepository());

  create = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const offer = await this.offers.create(
        this.userId(request),
        offerInputSchema.parse(request.body),
      );
      response.status(201).json(offer);
    } catch (error) {
      next(error);
    }
  };

  list = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const page = await this.offers.list(
        this.userId(request),
        listOffersQuerySchema.parse(request.query),
      );
      response.status(200).json(page);
    } catch (error) {
      next(error);
    }
  };

  get = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const offer = await this.offers.get(
        this.userId(request),
        this.offerId(request),
      );
      response.status(200).json(offer);
    } catch (error) {
      next(error);
    }
  };

  update = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const offer = await this.offers.update(
        this.userId(request),
        this.offerId(request),
        offerInputSchema.parse(request.body),
      );
      response.status(200).json(offer);
    } catch (error) {
      next(error);
    }
  };

  publish = async (
    request: Request,
    response: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const offer = await this.offers.publish(
        this.userId(request),
        this.offerId(request),
      );
      // Le contrat renvoie l'offre complète : le frontend lit son statut après publication.
      response.status(200).json(offer);
    } catch (error) {
      next(error);
    }
  };

  private userId(request: Request): string {
    const id = (request as AuthenticatedRequest).user?.id;
    if (!id) {
      throw new AppError(ERROR_CODES.UNAUTHENTICATED, 401);
    }
    return id;
  }

  private offerId(request: Request): string {
    return (request.params as unknown as OfferParams).offer_id;
  }
}
