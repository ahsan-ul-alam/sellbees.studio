<?php

namespace App\Providers;

use App\Support\Appearance;
use App\Support\Cloudinary;
use App\Support\MailSettings;
use App\Support\SiteContent;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;
use Inertia\ExceptionResponse;
use Inertia\Inertia;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->scoped(SiteContent::class);
        $this->app->scoped(Appearance::class);
        $this->app->scoped(Cloudinary::class);
        $this->app->scoped(MailSettings::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        $this->configureRateLimiting();
        $this->configurePasswordRules();
        $this->configureErrorPages();
    }

    /**
     * Limit how often a visitor can submit the project inquiry form.
     */
    protected function configureRateLimiting(): void
    {
        RateLimiter::for('inquiries', function (Request $request): Limit {
            return Limit::perMinute(5)
                ->by($request->ip())
                ->response(fn () => back()->withErrors([
                    'form' => 'You have sent several inquiries in a short time. Please wait a minute and try again.',
                ]));
        });

        RateLimiter::for('admin-login', function (Request $request): Limit {
            return Limit::perMinute(5)
                ->by(mb_strtolower((string) $request->input('email')).'|'.$request->ip())
                ->response(fn () => back()->withErrors([
                    'email' => 'Too many sign-in attempts. Please wait a minute and try again.',
                ])->onlyInput('email'));
        });

        RateLimiter::for('admin-password-reset', function (Request $request): Limit {
            return Limit::perMinute(5)
                ->by($request->ip())
                ->response(fn () => back()->withErrors([
                    'email' => 'Too many attempts. Please wait a minute and try again.',
                ])->onlyInput('email'));
        });

        RateLimiter::for('admin-password-change', function (Request $request): Limit {
            return Limit::perMinute(6)
                ->by((string) $request->user()?->getAuthIdentifier())
                ->response(fn () => back()->withErrors([
                    'current_password' => 'Too many attempts. Please wait a minute and try again.',
                ]));
        });
    }

    /**
     * Admin passwords: at least 10 characters (as studio:create-admin asks), with letters and numbers.
     */
    protected function configurePasswordRules(): void
    {
        Password::defaults(fn (): Password => Password::min(10)->max(255)->letters()->numbers());
    }

    /**
     * Render common HTTP errors through the studio's Inertia error page.
     */
    protected function configureErrorPages(): void
    {
        Inertia::handleExceptionsUsing(function (ExceptionResponse $response) {
            if (in_array($response->statusCode(), [403, 404, 419, 429, 500, 503])) {
                return $response->render('Error', [
                    'status' => $response->statusCode(),
                ])->withSharedData();
            }

            return null;
        });
    }
}
