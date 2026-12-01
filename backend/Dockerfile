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

# Copy backend source (includes pre-seeded database/database.sqlite)
COPY . .

# Install PHP dependencies for production
RUN composer install --no-dev --optimize-autoloader --no-interaction

# Ensure writable storage and SQLite database
RUN mkdir -p storage/framework/sessions storage/framework/views storage/framework/cache storage/logs database \
    && touch database/database.sqlite \
    && chmod -R 775 storage bootstrap/cache database \
    && chmod 664 database/database.sqlite

# Cloud Run injects PORT (default 8080)
ENV PORT=8080
ENV APP_ENV=production
ENV APP_DEBUG=false
ENV DB_CONNECTION=sqlite
ENV DB_DATABASE=/app/database/database.sqlite

EXPOSE 8080

CMD ["sh", "-c", "if [ -z \"$APP_KEY\" ]; then export APP_KEY=$(php artisan key:generate --show --no-ansi); fi && php artisan config:clear && php artisan serve --host=0.0.0.0 --port=${PORT}"]
