import { Request, Response } from 'express';
import { ProductService } from '../services/product.service';
import { asyncHandler } from '../../../utils/async-handler';
import { AuthenticatedRequest } from '../../../middlewares/auth.middleware';

const productService = new ProductService();

export const listProducts = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const { event_id } = req.params;
  const { include_hidden } = req.query;
  const products = await productService.list(parseInt(event_id), include_hidden === 'true');

  res.json({
    status: 'success',
    data: {
      products
    }
  });
});

export const getPublicProducts = asyncHandler(async (req: Request, res: Response) => {
  const { event_id } = req.params;
  const products = await productService.getPublicProducts(parseInt(event_id));

  res.json({
    status: 'success',
    data: {
      products
    }
  });
});

export const getProduct = asyncHandler(async (req: Request, res: Response) => {
  const { product_id } = req.params;
  const product = await productService.findById(parseInt(product_id));

  if (!product) {
    return res.status(404).json({
      status: 'error',
      message: 'Product not found'
    });
  }

  res.json({
    status: 'success',
    data: {
      product
    }
  });
});

export const createProduct = asyncHandler(async (req: Request, res: Response) => {
  const { event_id } = req.params;
  const productData = {
    ...req.body,
    event_id: parseInt(event_id)
  };

  const product = await productService.create(productData);

  res.status(201).json({
    status: 'success',
    data: {
      product
    }
  });
});

export const updateProduct = asyncHandler(async (req: Request, res: Response) => {
  const { product_id } = req.params;
  const product = await productService.update(parseInt(product_id), req.body);

  res.json({
    status: 'success',
    data: {
      product
    }
  });
});

export const sortProducts = asyncHandler(async (req: Request, res: Response) => {
  const { event_id } = req.params;
  const { products } = req.body;

  const success = await productService.updateSortOrder(parseInt(event_id), products);

  res.json({
    status: 'success',
    message: 'Products sorted successfully'
  });
});

export const deleteProduct = asyncHandler(async (req: Request, res: Response) => {
  const { product_id } = req.params;
  const success = await productService.delete(parseInt(product_id));

  if (!success) {
    return res.status(404).json({
      status: 'error',
      message: 'Product not found'
    });
  }

  res.json({
    status: 'success',
    message: 'Product deleted successfully'
  });
});

