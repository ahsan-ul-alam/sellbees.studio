<x-mail::message>
# Reset your password

Someone — hopefully you — asked to reset the password for the website admin panel. Choose a new password with the button below.

<x-mail::button :url="$resetUrl">
Choose a new password
</x-mail::button>

The link works once and expires in {{ $expiresInMinutes }} minutes.

If you did not ask for this, ignore this email: your password stays the same.
</x-mail::message>
