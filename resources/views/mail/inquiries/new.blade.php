<x-mail::message>
# New project inquiry

**{{ $inquiry->full_name }}**@if ($inquiry->company) from **{{ $inquiry->company }}**@endif sent an inquiry through the website.

<x-mail::table>
| | |
|:--|:--|
| Service | {{ $service }} |
| Budget | {{ $budget }} |
| Timeline | {{ $timeline }} |
| Email | {{ $inquiry->email }} |
@if ($inquiry->phone)
| Phone | {{ $inquiry->phone }} |
@endif
</x-mail::table>

## Project description

<x-mail::panel>
{{ $inquiry->description }}
</x-mail::panel>

@if ($inquiry->reference_url)
Reference: {{ $inquiry->reference_url }}
@endif

<x-mail::button :url="$adminUrl">
Open in the admin panel
</x-mail::button>

Reply to this email to answer {{ $inquiry->full_name }} directly.
</x-mail::message>
