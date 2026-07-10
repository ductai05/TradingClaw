import com.kms.katalon.core.webui.keyword.WebUiBuiltInKeywords as WebUI
import com.kms.katalon.core.testobject.TestObject
import com.kms.katalon.core.testobject.ConditionType
import internal.GlobalVariable as GlobalVariable
import com.kms.katalon.core.model.FailureHandling as FailureHandling

TestObject makeTO(String xpath) { TestObject to = new TestObject(); to.addProperty("xpath", ConditionType.EQUALS, xpath); return to }

WebUI.openBrowser(GlobalVariable.BASE_URL + '/')
WebUI.maximizeWindow()
WebUI.setText(makeTO("//input[@name='email']"), GlobalVariable.E2E_LOGIN_EMAIL)
WebUI.setText(makeTO("//input[@name='password']"), GlobalVariable.E2E_LOGIN_PASSWORD)
WebUI.click(makeTO("//button[contains(text(), 'Sign in')]"))

WebUI.waitForElementPresent(makeTO("//aside[@data-testid='desktop-sidebar']//a[contains(text(), 'Settings')]"), 10)
if (WebUI.waitForElementVisible(makeTO("//aside[@data-testid='desktop-sidebar']//a[contains(text(), 'Settings')]"), 3, FailureHandling.OPTIONAL)) {
    WebUI.click(makeTO("//aside[@data-testid='desktop-sidebar']//a[contains(text(), 'Settings')]"))
} else {
    WebUI.click(makeTO("//nav[@data-testid='mobile-bottom-nav']//a[contains(text(), 'Settings')]"))
}

WebUI.waitForElementVisible(makeTO("//label[text()='API Key']/following-sibling::input[@data-slot='input']"), 10)
WebUI.setText(makeTO("//label[text()='API Key']/following-sibling::input[@data-slot='input']"), 'NO_TRADE_PERMISSION_KEY')
WebUI.setText(makeTO("//label[text()='Secret Key']/following-sibling::div[@data-slot='input-password-wrapper']//input[@data-slot='input']"), 'SECRET_KEY')
WebUI.click(makeTO("//button[contains(text(), 'Update credentials')]"))

WebUI.waitForElementPresent(makeTO("//*[contains(text(), 'insufficient_permission') or contains(text(), 'Insufficient_permission')]"), 10)
WebUI.verifyElementPresent(makeTO("//*[contains(text(), 'insufficient_permission') or contains(text(), 'Insufficient_permission')]"), 5)
WebUI.closeBrowser()
