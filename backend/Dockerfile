FROM php:8.2-cli

# Install system dependencies & SQLite extension
RUN apt-get update && apt-get install -y \
    git \
    unzip \
    libsqlite3-dev \
    libzip-dev \
    && docker-php-ext-install pdo_sqlite zip \
    && rm -rf /var/lib/apt/lists/*

# Install Composer
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /app

# Copy backend source
COPY . .

# Install PHP dependencies for production
RUN composer install --no-dev --optimize-autoloader --no-interaction

# Ensure writable storage and seeded SQLite database
RUN mkdir -p storage/framework/sessions storage/framework/views storage/framework/cache storage/logs database \
    && touch database/database.sqlite \
    && chmod -R 775 storage bootstrap/cache database

# Cloud Run injects PORT (default 8080)
ENV PORT=8080
ENV APP_ENV=production
ENV APP_DEBUG=false
ENV DB_CONNECTION=sqlite
ENV DB_DATABASE=/app/database/database.sqlite

EXPOSE 8080

CMD php artisan config:clear && php -S 0.0.0.0:${PORT} -t public
