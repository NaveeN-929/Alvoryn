import { Request, Response } from 'express';
import { ProductCategoryService } from '../services/product-category.service';
import { asyncHandler } from '../../../utils/async-handler';

const productCategoryService = new ProductCategoryService();

export const listProductCategories = asyncHandler(async (req: Request, res: Response) => {
  const { event_id } = req.params;
  const categories = await productCategoryService.list(parseInt(event_id));

  res.json({
    status: 'success',
    data: {
      product_categories: categories
    }
  });
});

export const getProductCategory = asyncHandler(async (req: Request, res: Response) => {
  const { category_id } = req.params;
  const category = await productCategoryService.findById(parseInt(category_id));

  if (!category) {
    return res.status(404).json({
      status: 'error',
      message: 'Product category not found'
    });
  }

  res.json({
    status: 'success',
    data: {
      product_category: category
    }
  });
});

export const createProductCategory = asyncHandler(async (req: Request, res: Response) => {
  const { event_id } = req.params;
  const categoryData = {
    ...req.body,
    event_id: parseInt(event_id)
  };

  const category = await productCategoryService.create(categoryData);

  res.status(201).json({
    status: 'success',
    data: {
      product_category: category
    }
  });
});

export const updateProductCategory = asyncHandler(async (req: Request, res: Response) => {
  const { category_id } = req.params;
  const category = await productCategoryService.update(parseInt(category_id), req.body);

  res.json({
    status: 'success',
    data: {
      product_category: category
    }
  });
});

export const deleteProductCategory = asyncHandler(async (req: Request, res: Response) => {
  const { category_id } = req.params;
  const success = await productCategoryService.delete(parseInt(category_id));

  if (!success) {
    return res.status(404).json({
      status: 'error',
      message: 'Product category not found'
    });
  }

  res.json({
    status: 'success',
    message: 'Product category deleted successfully'
  });
});

