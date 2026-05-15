from django import forms
from .models import Booking


class SearchForm(forms.Form):
    from_city = forms.CharField(max_length=100, required=False, widget=forms.TextInput(attrs={'placeholder': 'From city'}))
    to_city = forms.CharField(max_length=100, required=False, widget=forms.TextInput(attrs={'placeholder': 'To city'}))
    date = forms.DateField(required=False, widget=forms.DateInput(attrs={'type': 'date'}))


class BookingForm(forms.ModelForm):
    class Meta:
        model = Booking
        fields = ['passenger_name', 'email', 'phone', 'seats_booked']
        widgets = {
            'passenger_name': forms.TextInput(attrs={'placeholder': 'Full name'}),
            'email': forms.EmailInput(attrs={'placeholder': 'Email address'}),
            'phone': forms.TextInput(attrs={'placeholder': 'Mobile number'}),
            'seats_booked': forms.NumberInput(attrs={'min': 1, 'max': 6}),
        }
