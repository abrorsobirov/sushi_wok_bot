-- The customer follows the order: being prepared (tasdiqlandi), waiting for the courier, on the way.
ALTER TYPE "OrderStatus" ADD VALUE 'kuryer' BEFORE 'yetkazildi';
ALTER TYPE "OrderStatus" ADD VALUE 'yolda' BEFORE 'yetkazildi';
