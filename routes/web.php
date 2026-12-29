<?php

use App\Http\Controllers\Admin\AccountController;
use App\Http\Controllers\Admin\AppearanceController;
use App\Http\Controllers\Admin\AuthController;
use App\Http\Controllers\Admin\CloudinarySettingsController;
use App\Http\Controllers\Admin\DashboardController;
use App\Http\Controllers\Admin\EmailSettingsController;
use App\Http\Controllers\Admin\InquiryController;
use App\Http\Controllers\Admin\MediaUploadController;
use App\Http\Controllers\Admin\PasswordResetController;
use App\Http\Controllers\Admin\ProjectController as AdminProjectController;
use App\Http\Controllers\Admin\SectionController;
use App\Http\Controllers\HomeController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\ProjectInquiryController;
use App\Http\Controllers\SeoController;
use Illuminate\Support\Facades\Route;

Route::get('/', HomeController::class)->name('home');

Route::get('/work/{slug}', [ProjectController::class, 'show'])
    ->where('slug', '[A-Za-z0-9_-]+')
    ->name('projects.show');

Route::get('/robots.txt', [SeoController::class, 'robots'])->name('seo.robots');
Route::get('/sitemap.xml', [SeoController::class, 'sitemap'])->name('seo.sitemap');
Route::get('/site.webmanifest', [SeoController::class, 'manifest'])->name('seo.manifest');

Route::post('/inquiries', [ProjectInquiryController::class, 'store'])
    ->middleware('throttle:inquiries')
    ->name('inquiries.store');

Route::prefix('admin')->name('admin.')->group(function () {
    Route::middleware('guest')->group(function () {
        Route::get('/login', [AuthController::class, 'create'])->name('login');
        Route::post('/login', [AuthController::class, 'store'])->middleware('throttle:admin-login')->name('login.store');

        Route::get('/forgot-password', [PasswordResetController::class, 'create'])->name('password.request');
        Route::post('/forgot-password', [PasswordResetController::class, 'store'])->middleware('throttle:admin-password-reset')->name('password.email');
        Route::get('/reset-password/{token}', [PasswordResetController::class, 'edit'])->name('password.reset');
        Route::post('/reset-password', [PasswordResetController::class, 'update'])->middleware('throttle:admin-password-reset')->name('password.update');
    });

    Route::middleware('auth')->group(function () {
        Route::post('/logout', [AuthController::class, 'destroy'])->name('logout');

        Route::get('/', DashboardController::class)->name('dashboard');

        Route::get('/account', [AccountController::class, 'edit'])->name('account.edit');
        Route::put('/account', [AccountController::class, 'update'])->middleware('throttle:admin-password-change')->name('account.update');
        Route::put('/account/password', [AccountController::class, 'updatePassword'])->middleware('throttle:admin-password-change')->name('account.password');

        Route::get('/sections', [SectionController::class, 'index'])->name('sections.index');
        Route::patch('/sections/layout', [SectionController::class, 'updateLayout'])->name('sections.layout');

        Route::get('/appearance', [AppearanceController::class, 'edit'])->name('appearance.edit');
        Route::put('/appearance', [AppearanceController::class, 'update'])->name('appearance.update');
        Route::delete('/appearance', [AppearanceController::class, 'destroy'])->name('appearance.destroy');

        Route::get('/cloudinary', [CloudinarySettingsController::class, 'edit'])->name('cloudinary.edit');
        Route::put('/cloudinary', [CloudinarySettingsController::class, 'update'])->name('cloudinary.update');
        Route::post('/cloudinary/test', [CloudinarySettingsController::class, 'test'])->middleware('throttle:10,1')->name('cloudinary.test');
        Route::delete('/cloudinary', [CloudinarySettingsController::class, 'destroy'])->name('cloudinary.destroy');
        Route::patch('/projects/order', [AdminProjectController::class, 'reorder'])->name('projects.reorder');
        Route::patch('/projects/{project}/visibility', [AdminProjectController::class, 'togglePublished'])->name('projects.visibility');
        Route::delete('/projects/{project}/redirects/{redirect}', [AdminProjectController::class, 'destroyRedirect'])->scopeBindings()->name('projects.redirects.destroy');
        Route::resource('projects', AdminProjectController::class)->except('show');

        Route::get('/email', [EmailSettingsController::class, 'edit'])->name('email.edit');
        Route::put('/email', [EmailSettingsController::class, 'update'])->name('email.update');
        Route::post('/email/test', [EmailSettingsController::class, 'test'])->middleware('throttle:5,1')->name('email.test');
        Route::delete('/email', [EmailSettingsController::class, 'destroy'])->name('email.destroy');
        Route::post('/media', MediaUploadController::class)->middleware('throttle:60,1')->name('media.upload');

        Route::get('/inquiries', [InquiryController::class, 'index'])->name('inquiries.index');
        Route::get('/inquiries/export', [InquiryController::class, 'export'])->name('inquiries.export');
        Route::get('/inquiries/{inquiry}', [InquiryController::class, 'show'])->name('inquiries.show');
        Route::put('/inquiries/{inquiry}', [InquiryController::class, 'update'])->name('inquiries.update');
        Route::post('/inquiries/{inquiry}/unread', [InquiryController::class, 'markUnread'])->name('inquiries.unread');
        Route::delete('/inquiries/{inquiry}', [InquiryController::class, 'destroy'])->name('inquiries.destroy');

        Route::whereIn('key', array_keys(config('sections')))->group(function () {
            Route::get('/sections/{key}', [SectionController::class, 'edit'])->name('sections.edit');
            Route::put('/sections/{key}', [SectionController::class, 'update'])->name('sections.update');
            Route::delete('/sections/{key}/content', [SectionController::class, 'reset'])->name('sections.reset');
        });
    });
});
